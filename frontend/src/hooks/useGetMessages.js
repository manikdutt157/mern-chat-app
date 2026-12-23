import { useEffect, useState } from "react"
import useConversation from "../zustand/useConversation";
import toast from "react-hot-toast";
import { apiUrl, readJsonResponse } from "../utils/api";

const useGetMessages = () => {
  const [loading, setLoading] = useState(false);
  const {messages, setMessages, selectedConversation} = useConversation()

  useEffect(() => {
    const getMessages = async () => {
        setLoading(true)
        try {
            const res = await fetch(apiUrl(`/api/messages/${selectedConversation._id}`), { credentials: "include" })
            const data = await readJsonResponse(res);
            if(!res.ok || data?.error) throw new Error(data?.error || `Failed to load messages (${res.status})`)
            setMessages(data)
        } catch (error) {
            toast.error(error.message)
        }finally{
            setLoading(false)
        }
    }
    if(selectedConversation?._id) getMessages()
  }, [selectedConversation?._id,setMessages])

  return { messages, loading }
}

export default useGetMessages
