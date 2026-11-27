import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { resetPassword, clearMessages } from "../features/authSlice";

export default function ResetPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token } = useParams();
  const { loading, error, resetPasswordMessage } = useSelector((state) => state.auth);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    dispatch(clearMessages());
  }, [dispatch]);

  const validate = () => {
    let valid = true;
    setPasswordError(null);
    setConfirmPasswordError(null);

    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      valid = false;
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      valid = false;
    }
    return valid;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    dispatch(resetPassword({ token, password })).then((res) => {
      if (res.meta.requestStatus === "fulfilled") {
        // Redirect to login after successful reset
        navigate("/");
      }
    });
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded shadow">
      <h2 className="text-2xl font-semibold mb-4">Reset Password</h2>
      {resetPasswordMessage && <p className="text-green-600 mb-4">{resetPasswordMessage}</p>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="password" className="block mb-1 font-medium">
          New Password
        </label>
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          className="w-full p-2 border rounded mb-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
        />
        {passwordError && <p className="text-red-600 mb-2">{passwordError}</p>}

        <label htmlFor="confirmPassword" className="block mb-1 font-medium">
          Confirm New Password
        </label>
        <input
          id="confirmPassword"
          type={showPassword ? "text" : "password"}
          className="w-full p-2 border rounded mb-2"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={loading}
        />
        {confirmPasswordError && <p className="text-red-600 mb-2">{confirmPasswordError}</p>}

        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            className="mr-2"
          />
          Show Password
        </label>

        {error && <p className="text-red-600 mb-2">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded disabled:opacity-50"
        >
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>
    </div>
  );
}
