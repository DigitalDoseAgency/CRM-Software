import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./login.css";
import logo from "../assets/logo.png";
import { loginUser } from "../api/auth";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    role: "",
    username: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    let newErrors = {};
    if (!formData.role)            newErrors.role     = "Please select account type";
    if (!formData.username.trim())  newErrors.username = "Username or Email required";
    if (!formData.password.trim())  newErrors.password = "Password required";
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);

      const response = await loginUser({
        username: formData.username,
        password: formData.password,
      });

      // Destructure all user fields returned from your backend
      const { token, role, username, email, team } = response.data;

      if (role !== formData.role) {
        alert("Selected role does not match your account role.");
        return;
      }

      // Store ALL data required by the Settings and Sidebar components
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
      localStorage.setItem("username", username);
      localStorage.setItem("userEmail", email || ""); 
      localStorage.setItem("team", team || "None");

      navigate("/dashboard");

    } catch (error) {
      const msg = error.response?.data?.error || error.response?.data?.message || error.message || "Login failed";
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-wrapper">
        <div className="logo">
          <img src={logo} alt="DigitalDose Logo" />
          <div className="logo-text">
            <span className="digital">Digital</span>
            <span className="dose">Dose</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label>Account Type</label>
            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="">Select Account Type</option>
              <option value="admin">Administration</option>
              <option value="manager">Manager</option>
              <option value="hr">HR</option>
              <option value="employee">Employee</option>
              <option value="client">Client</option>
            </select>
            {errors.role && <div className="error">{errors.role}</div>}
          </div>

          <div className="form-group">
            <label>Username or Email</label>
            <input
              type="text"
              name="username"
              className="input-gray"
              value={formData.username}
              onChange={handleChange}
            />
            {errors.username && <div className="error">{errors.username}</div>}
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="input-gray"
                value={formData.password}
                onChange={handleChange}
                minLength="6"
              />
              <span
                className="toggle-password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </span>
            </div>
            {errors.password && <div className="error">{errors.password}</div>}
          </div>

          <div className="actions">
            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? "Logging in..." : "LOGIN"}
            </button>
            <Link to="/forgot-password" className="forgot">Forgot Password?</Link>
          </div>

          <div className="signup-link">
            <span>Don't have an account?</span>
            <Link to="/signup">Sign Up</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;