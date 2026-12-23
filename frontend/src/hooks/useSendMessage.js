import { useState } from "react"
import useConversation from "../zustand/useConversation"
import toast from "react-hot-toast";
import { apiUrl, readJsonResponse } from "../utils/api";

const useSendMessage = () => {
  
    const [loading, setLoading] = useState(false)
    const {messages, setMessages, selectedConversation} = useConversation();

    const sendMessage = async (formData) => {
        setLoading(true);
        try {
            const res = await fetch(apiUrl(`/api/messages/send/${selectedConversation._id}`), {
                method: "POST",
                credentials: "include",
                body: formData
            });
            
            const data = await readJsonResponse(res);
            if(!res.ok || data?.error) throw new Error(data?.error || `Failed to send message (${res.status})`);

            setMessages([...messages, data]);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    }
    return {sendMessage, loading}
}

export default useSendMessage
