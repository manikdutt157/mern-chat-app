import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiUrl, readJsonResponse } from "../utils/api";
const useGetConversation = () => {
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    const getConversation = async () => {
      setLoading(true);
      try {
        const res = await fetch(apiUrl("/api/users"), { credentials: "include" });
        const data = await readJsonResponse(res);
        if (!res.ok || data?.error) {
          throw new Error(data?.error || `Failed to load users (${res.status})`);
        }
        setConversations(data);
      } catch (error) {
        toast.error(error.message);
      }
      finally {
        setLoading(false);
      }
    };

    getConversation();
  }, []);

  return {loading, conversations}
};

export default useGetConversation;
