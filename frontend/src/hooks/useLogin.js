import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "../context/AuthContext";
import { apiUrl, readJsonResponse } from "../utils/api";

const useLogin = () => {
  const [loading, setLoading] = useState(false);
  const { setAuthUser } = useAuthContext();

  const login = async (username, password) => {

    const success = handleInputErrors(username, password)
    if(!success) return ;

    setLoading(true);
    try {
      const res = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });
      const data = await readJsonResponse(res);
      if (!res.ok || data?.error) {
        throw new Error(data?.error || `Login failed (${res.status})`);
      }
      localStorage.setItem("chat-user", JSON.stringify(data));
      setAuthUser(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return {loading, login}
};

export default useLogin;

function handleInputErrors(username, password) {

    if( !username || !password  ) {
        toast.error('Please fill in all fields')
        return false
    }
    

    return true
}