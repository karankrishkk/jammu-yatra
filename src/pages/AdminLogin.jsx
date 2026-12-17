import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API_BASE_URL from "../api";


export default function AdminLogin() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    

    const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
        const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email.trim(),
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            setError(data.message || "Login failed!");
            return;
        }

        sessionStorage.setItem("adminToken", data.token);
        navigate("/admin/dashboard");

    } catch {
        setError("Server se connection nahi ho pa raha!");
    } finally {
        setLoading(false);
    }
};



    return (
        <div className="container d-flex justify-content-center align-items-center min-vh-100">
            <div className="card shadow p-4" style={{ width: "400px" }}>
                <h3 className="text-center mb-4 fw-bold">
                    Jammu Yatra Admin
                </h3>
                <form onSubmit={handleLogin}>
                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}
                <div className="mb-3">
                    <label className="form-label ms-2">Email</label>

                    <input 
                        type="email" 
                        className="form-control"
                        placeholder="Enter admin email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label ms-2">Password</label>

                    <input 
                        type="password"
                        className="form-control" 
                        placeholder="Enter Admin password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                <button
                    type="submit"
                    className="btn btn-dark w-100"
                    disabled={loading}
                >
                    {loading ? "Logging in..." : "Login"}
                </button>
                </form>
            </div>
        </div>
        
    );
}