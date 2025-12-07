import { useEffect, useState } from "react";
import api from "../services/api";

type TestResponse = {
  message: string;
};

const Home: React.FC = () => {
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    api.get<TestResponse>("/test")
      .then((res) => {
        setMessage(res.data.message);
        console.log(res.data.message);
      })
      .catch((err) => {
        console.error("Erreur backend :", err);
      });
  }, []);

  return (
    <div>
      <h1>Accueil</h1>
      <p>Message du serveur : {message}</p>
    </div>
  );
};

export default Home;
