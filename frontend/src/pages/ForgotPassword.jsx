import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { forgotPassword, clearMessages } from "../features/authSlice";

export default function ForgotPassword() {
  const dispatch = useDispatch();
  const { loading, error, forgotPasswordMessage } = useSelector((state) => state.auth);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState(null);

  const validateEmail = (email) => {
    // email regex
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setEmailError(null);
    dispatch(clearMessages());

    if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address");
      return;
    }

    dispatch(forgotPassword(email));
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded shadow">
      <h2 className="text-2xl font-semibold mb-4">Forgot Password</h2>
      {forgotPasswordMessage ? (
        <p className="text-green-600">{forgotPasswordMessage}</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label htmlFor="email" className="block mb-1 font-medium">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            className="w-full p-2 border rounded mb-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />
          {emailError && <p className="text-red-600 mb-2">{emailError}</p>}
          {error && <p className="text-red-600 mb-2">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      )}
    </div>
  );
}
