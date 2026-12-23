import { createContext, useContext, useEffect, useState } from "react";
import { useAuthContext } from "./AuthContext";
import io from "socket.io-client"

export const SocketContext = createContext();

export const useSocketContext = () => {
    return useContext(SocketContext);
}

export const SocketContextProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const {authUser} = useAuthContext();


    useEffect(() => {
        if(authUser) {
            const socketUrl =
                import.meta.env.VITE_SOCKET_URL ||
                import.meta.env.VITE_API_URL ||
                window.location.origin;
            const socket = io(socketUrl, {
                withCredentials: true,
                path: "/api/socket.io",
                transports: ["websocket"],
            });

            setSocket(socket);

            // socket.on is used to listen to the events. can be used both client and server side
            socket.on("getOnlineUsers", (users)=> {
                setOnlineUsers(users);
            })
            
            return () => socket.close();
        } else {
            if(socket) {
                socket.close();
                setSocket(null);
            }
        }
    }, [authUser])
    
    return (
        <SocketContext.Provider value={{socket, onlineUsers}}>
            {children}
        </SocketContext.Provider>
    )
}
