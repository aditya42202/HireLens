import { useEffect, useState } from 'react';
import { getSocket } from '../services/socket';

const useSocket = () => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socketInstance = getSocket();
    
    if (socketInstance) {
      setSocket(socketInstance);
      setIsConnected(socketInstance.connected);

      socketInstance.on('connect', () => {
        setIsConnected(true);
      });

      socketInstance.on('disconnect', () => {
        setIsConnected(false);
      });

      return () => {
        socketInstance.off('connect');
        socketInstance.off('disconnect');
      };
    }
  }, []);

  return { socket, isConnected };
};

export default useSocket;
