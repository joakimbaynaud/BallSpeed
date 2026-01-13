import { useState, useEffect, useRef } from 'react';

export default function SpeedReceiver() {
    const [connected, setConnected] = useState(false);
    const [roomCode, setRoomCode] = useState('');
    const [joinedRoom, setJoinedRoom] = useState(false);
    const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);
    const [shotType, setShotType] = useState<string>('');
    const [history, setHistory] = useState<Array<{ speed: number; shotType: string; timestamp: string }>>([]);
    const [message, setMessage] = useState('');
    const [useSoundTrigger, setUseSoundTrigger] = useState(false);
    const wsRef = useRef<WebSocket | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);

    useEffect(() => {
        const ws = new WebSocket('ws://localhost:3000');
        wsRef.current = ws;

        ws.onopen = () => setConnected(true);
        ws.onclose = () => setConnected(false);
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'room_joined') {
                setJoinedRoom(true);
                setMessage('Connected to room!');
                setTimeout(() => setMessage(''), 2000);
            } else if (data.type === 'speed') {
                setCurrentSpeed(data.speed);
                setShotType(data.shotType);
                setHistory(prev => [{ speed: data.speed, shotType: data.shotType, timestamp: data.timestamp }, ...prev.slice(0, 9)]);

                // Play sound on new speed
                playBeep();
            } else if (data.type === 'error') {
                setMessage(data.message);
            }
        };

        return () => ws.close();
    }, []);

    const playBeep = () => {
        try {
            const ctx = new AudioContext();
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.frequency.value = 880;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

            oscillator.start();
            oscillator.stop(ctx.currentTime + 0.2);
        } catch (error) {
            // Audio not available
        }
    };

    const joinRoom = () => {
        if (!roomCode.trim() || !wsRef.current) return;
        wsRef.current.send(JSON.stringify({ type: 'join_room', code: roomCode.toUpperCase() }));
    };

    // Sound trigger detection
    useEffect(() => {
        if (!useSoundTrigger) return;

        let animationId: number;
        let analyser: AnalyserNode;

        const startListening = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                audioContextRef.current = new AudioContext();
                const source = audioContextRef.current.createMediaStreamSource(stream);
                analyser = audioContextRef.current.createAnalyser();
                analyser.fftSize = 256;
                source.connect(analyser);

                const dataArray = new Uint8Array(analyser.frequencyBinCount);

                const checkSound = () => {
                    analyser.getByteFrequencyData(dataArray);
                    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

                    // Trigger on loud sound (adjust threshold as needed)
                    if (average > 100) {
                        setMessage('Sound detected! Waiting for speed...');
                        setTimeout(() => setMessage(''), 2000);
                    }

                    animationId = requestAnimationFrame(checkSound);
                };

                checkSound();
            } catch (error) {
                setMessage('Failed to access microphone');
            }
        };

        startListening();

        return () => {
            if (animationId) cancelAnimationFrame(animationId);
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, [useSoundTrigger]);

    return (
        <div className="page container">
            <div className="page-header">
                <h1 className="page-title">📱 Speed Receiver</h1>
                <p className="page-subtitle">Display speed from another device</p>
            </div>

            {message && (
                <div className="toast toast-success animate-slide-in">{message}</div>
            )}

            {/* Connection status */}
            <div className="card" style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: connected ? 'var(--color-success)' : 'var(--color-error)'
                    }}></span>
                    <span>{connected ? 'Connected to server' : 'Disconnected'}</span>
                </div>
            </div>

            {!joinedRoom ? (
                /* Join Room */
                <div className="card">
                    <h3 style={{ marginBottom: '1rem' }}>Enter Room Code</h3>
                    <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>
                        Get the code from the device measuring the speed
                    </p>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="ABCD12"
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                            style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.25rem', fontFamily: 'monospace' }}
                            maxLength={6}
                        />
                        <button className="btn btn-primary" onClick={joinRoom} disabled={!connected || roomCode.length !== 6}>
                            Join
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    {/* Speed Display */}
                    <div className="card" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <div style={{ marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>
                            Room: <strong>{roomCode}</strong>
                        </div>
                        {currentSpeed !== null ? (
                            <>
                                <div className="speed-display" style={{ fontSize: '8rem' }}>
                                    {currentSpeed.toFixed(1)}
                                </div>
                                <div className="speed-unit">km/h</div>
                                <div className="badge badge-primary" style={{ marginTop: '1rem', fontSize: '1rem' }}>
                                    {shotType}
                                </div>
                            </>
                        ) : (
                            <div style={{ padding: '4rem 0', color: 'var(--color-text-muted)' }}>
                                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⏳</div>
                                <p>Waiting for speed measurement...</p>
                            </div>
                        )}
                    </div>

                    {/* Sound trigger option */}
                    <div className="card" style={{ marginBottom: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h4>🔊 Sound Trigger</h4>
                                <p className="page-subtitle" style={{ fontSize: '0.875rem' }}>
                                    Detect ball hit sound to anticipate measurement
                                </p>
                            </div>
                            <button
                                className={`btn ${useSoundTrigger ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setUseSoundTrigger(!useSoundTrigger)}
                            >
                                {useSoundTrigger ? 'On' : 'Off'}
                            </button>
                        </div>
                    </div>

                    {/* History */}
                    {history.length > 0 && (
                        <div className="card">
                            <h3 style={{ marginBottom: '1rem' }}>Recent Measurements</h3>
                            <div className="list">
                                {history.map((item, index) => (
                                    <div key={index} className="list-item">
                                        <div className="list-item-info">
                                            <span className="list-item-title" style={{ fontSize: '1.25rem' }}>
                                                {item.speed.toFixed(1)} km/h
                                            </span>
                                            <span className="list-item-subtitle">
                                                {item.shotType} • {new Date(item.timestamp).toLocaleTimeString()}
                                            </span>
                                        </div>
                                        {index === 0 && <span className="badge badge-success">Latest</span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
