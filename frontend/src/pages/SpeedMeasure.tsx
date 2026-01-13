import { useRef, useState, useEffect, useCallback } from 'react';
import { sessionsApi } from '../utils/api';
import { Camera, Square, Play, Save, VideoOff } from 'lucide-react';

const BALL_DIAMETER_CM = 6.7; // Standard tennis ball diameter
const MIN_BALL_PIXELS = 10;
const MAX_BALL_PIXELS = 200;

interface BallPosition {
    x: number;
    y: number;
    radius: number;
    timestamp: number;
}

export default function SpeedMeasure() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);
    const [sessionId, setSessionId] = useState<number | null>(null);
    const [sessionActive, setSessionActive] = useState(false);
    const [measurements, setMeasurements] = useState<number[]>([]);
    const [shotType, setShotType] = useState('SERVE');
    const [message, setMessage] = useState('');
    const [wsConnected, setWsConnected] = useState(false);
    const [roomCode, setRoomCode] = useState<string | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const lastPositionRef = useRef<BallPosition | null>(null);
    const animationRef = useRef<number | null>(null);

    // WebSocket connection for sharing speed
    useEffect(() => {
        const ws = new WebSocket('ws://localhost:3000');
        wsRef.current = ws;

        ws.onopen = () => setWsConnected(true);
        ws.onclose = () => setWsConnected(false);
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'room_created') {
                setRoomCode(data.code);
            }
        };

        return () => ws.close();
    }, []);

    const createRoom = () => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'create_room' }));
        }
    };

    const shareSpeed = (speed: number) => {
        if (wsRef.current?.readyState === WebSocket.OPEN && roomCode) {
            wsRef.current.send(JSON.stringify({ type: 'speed', speed, shotType }));
        }
    };

    // Start camera
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment', width: 1280, height: 720 }
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setCameraActive(true);
            }
        } catch (error) {
            setMessage('Failed to access camera. Please allow camera permissions.');
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (videoRef.current?.srcObject) {
            const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        setCameraActive(false);
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
    };

    // Detect tennis ball (yellow-green color)
    const detectBall = useCallback(() => {
        if (!videoRef.current || !canvasRef.current || !cameraActive) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Find yellow-green pixels (tennis ball color)
        let totalX = 0, totalY = 0, count = 0;
        const ballPixels: { x: number; y: number }[] = [];

        for (let y = 0; y < canvas.height; y += 2) {
            for (let x = 0; x < canvas.width; x += 2) {
                const i = (y * canvas.width + x) * 4;
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];

                // Detect yellow-green (tennis ball) - HSL detection
                const max = Math.max(r, g, b);
                const min = Math.min(r, g, b);
                const l = (max + min) / 2;

                if (l > 80 && l < 230) { // Brightness filter
                    const d = max - min;
                    if (d > 30) { // Saturation filter
                        // Yellow-green hue check
                        if (g > r * 0.7 && g > b * 1.2 && r > 100 && g > 120) {
                            totalX += x;
                            totalY += y;
                            count++;
                            ballPixels.push({ x, y });
                        }
                    }
                }
            }
        }

        if (count > MIN_BALL_PIXELS && count < MAX_BALL_PIXELS * 4) {
            const centerX = totalX / count;
            const centerY = totalY / count;

            // Estimate ball radius from pixel count
            const radius = Math.sqrt(count / Math.PI);

            if (radius > MIN_BALL_PIXELS / 2 && radius < MAX_BALL_PIXELS) {
                const now = performance.now();
                const currentPos: BallPosition = { x: centerX, y: centerY, radius, timestamp: now };

                // Draw detection overlay
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                ctx.strokeStyle = '#00ff00';
                ctx.lineWidth = 3;
                ctx.stroke();

                // Calculate speed if we have previous position
                if (lastPositionRef.current) {
                    const prev = lastPositionRef.current;
                    const timeDiff = (now - prev.timestamp) / 1000; // seconds

                    if (timeDiff > 0.01 && timeDiff < 0.5) {
                        const pixelDist = Math.sqrt(
                            Math.pow(centerX - prev.x, 2) + Math.pow(centerY - prev.y, 2)
                        );

                        // Average radius for scale calculation
                        const avgRadius = (radius + prev.radius) / 2;
                        const pixelsPerCm = avgRadius / (BALL_DIAMETER_CM / 2);
                        const distanceCm = pixelDist / pixelsPerCm;

                        // Speed in km/h
                        const speedCmPerSec = distanceCm / timeDiff;
                        const speedKmH = speedCmPerSec * 0.036;

                        // Only register significant movement
                        if (speedKmH > 10 && speedKmH < 300) {
                            setCurrentSpeed(speedKmH);
                        }
                    }
                }

                lastPositionRef.current = currentPos;
            }
        }

        animationRef.current = requestAnimationFrame(detectBall);
    }, [cameraActive]);

    // Start detection loop when camera is active
    useEffect(() => {
        if (cameraActive) {
            animationRef.current = requestAnimationFrame(detectBall);
        }
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [cameraActive, detectBall]);

    // Session management
    const startSession = async () => {
        try {
            const session = await sessionsApi.create(`Training ${new Date().toLocaleString()}`);
            setSessionId(session.id);
            setSessionActive(true);
            setMeasurements([]);
            setMessage('Session started! Point camera at the ball.');
        } catch (error) {
            setMessage('Failed to start session');
        }
    };

    const endSession = async () => {
        if (!sessionId) return;
        try {
            await sessionsApi.end(sessionId);
            setSessionActive(false);
            setMessage(`Session ended. ${measurements.length} measurements recorded.`);
        } catch (error) {
            setMessage('Failed to end session');
        }
    };

    const recordSpeed = async () => {
        if (!sessionId || !currentSpeed) return;
        try {
            await sessionsApi.recordSpeed(sessionId, currentSpeed, shotType);
            setMeasurements(prev => [...prev, currentSpeed]);
            shareSpeed(currentSpeed);
            setMessage(`Recorded: ${currentSpeed.toFixed(1)} km/h`);
            setTimeout(() => setMessage(''), 2000);
        } catch (error) {
            setMessage('Failed to record speed');
        }
    };

    return (
        <div className="page container">
            <div className="page-header">
                <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Camera size={32} /> Speed Measurement
                </h1>
                <p className="page-subtitle">Point the camera at the tennis ball to measure speed</p>
            </div>

            {message && (
                <div className="toast toast-success animate-slide-in">{message}</div>
            )}

            {/* Room sharing */}
            {wsConnected && (
                <div className="card" style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ color: 'var(--color-success)' }}>● Connected</span>
                            {roomCode && (
                                <span style={{ marginLeft: '1rem' }}>
                                    Share code: <strong className="room-code" style={{ fontSize: '1rem', padding: '0.25rem 0.5rem' }}>{roomCode}</strong>
                                </span>
                            )}
                        </div>
                        {!roomCode && (
                            <button className="btn btn-secondary btn-sm" onClick={createRoom}>
                                Create Share Room
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Camera view */}
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '1.5rem' }}>
                <div className="camera-container">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="camera-video"
                        style={{ display: cameraActive ? 'block' : 'none' }}
                    />
                    <canvas
                        ref={canvasRef}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            display: cameraActive ? 'block' : 'none'
                        }}
                    />
                    {!cameraActive && (
                        <div className="camera-overlay" style={{ background: 'var(--color-bg-card)' }}>
                            <div style={{ marginBottom: '1rem', color: 'var(--color-text-muted)' }}><VideoOff size={64} /></div>
                            <p>Camera not active</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Speed display */}
            <div className="card" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                {currentSpeed !== null ? (
                    <>
                        <span className="speed-display">{currentSpeed.toFixed(1)}</span>
                        <span className="speed-unit">km/h</span>
                    </>
                ) : (
                    <div style={{ padding: '2rem', color: 'var(--color-text-muted)' }}>
                        Waiting for ball detection...
                        {/* TEST CONTROL */}
                        <div style={{ marginTop: '1rem' }}>
                            <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => setCurrentSpeed(Math.floor(Math.random() * 100) + 50)}
                            >
                                (Debug) Simulate Speed
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Shot type selector */}
            <div className="tabs" style={{ marginBottom: '1rem' }}>
                {['SERVE', 'FOREHAND', 'BACKHAND', 'VOLLEY'].map(type => (
                    <button
                        key={type}
                        className={`tab ${shotType === type ? 'active' : ''}`}
                        onClick={() => setShotType(type)}
                    >
                        {type}
                    </button>
                ))}
            </div>

            {/* Controls */}
            <div className="grid grid-2" style={{ gap: '1rem' }}>
                {!cameraActive ? (
                    <button className="btn btn-primary btn-lg btn-full" onClick={startCamera}>
                        <Camera style={{ marginRight: '0.5rem' }} /> Start Camera
                    </button>
                ) : (
                    <button className="btn btn-secondary btn-lg btn-full" onClick={stopCamera}>
                        <Square style={{ marginRight: '0.5rem' }} /> Stop Camera
                    </button>
                )}

                {!sessionActive ? (
                    <button
                        className="btn btn-primary btn-lg btn-full"
                        onClick={startSession}
                        disabled={!cameraActive}
                    >
                        <Play style={{ marginRight: '0.5rem' }} /> Start Session
                    </button>
                ) : (
                    <button className="btn btn-danger btn-lg btn-full" onClick={endSession}>
                        <Square style={{ marginRight: '0.5rem' }} /> End Session
                    </button>
                )}
            </div>

            {sessionActive && currentSpeed && (
                <button
                    className="btn btn-primary btn-lg btn-full"
                    onClick={recordSpeed}
                    style={{ marginTop: '1rem' }}
                >
                    <Save style={{ marginRight: '0.5rem' }} /> Record {currentSpeed.toFixed(1)} km/h
                </button>
            )}

            {/* Session stats */}
            {measurements.length > 0 && (
                <div className="card" style={{ marginTop: '1.5rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>Session Statistics</h3>
                    <div className="stats-grid">
                        <div className="stat-card card">
                            <div className="stat-value">{measurements.length}</div>
                            <div className="stat-label">Measurements</div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-value">
                                {(measurements.reduce((a, b) => a + b, 0) / measurements.length).toFixed(1)}
                            </div>
                            <div className="stat-label">Avg (km/h)</div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-value" style={{ color: 'var(--color-secondary)' }}>
                                {Math.max(...measurements).toFixed(1)}
                            </div>
                            <div className="stat-label">Max (km/h)</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
