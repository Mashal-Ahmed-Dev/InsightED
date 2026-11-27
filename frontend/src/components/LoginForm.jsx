// import { useState } from "react";
// import { useDispatch, useSelector } from "react-redux";
// import { Link } from "react-router-dom";
// import { loginUserThunk } from "../features/authSlice"; // thunk from slice

// export default function LoginForm() {
//   const dispatch = useDispatch();
//   const { error, loading } = useSelector((state) => state.auth);

//   const [username, setUsername] = useState("");
//   const [password, setPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     dispatch(loginUserThunk({ username, password }));
//   };

//   return (
//     <div className="flex justify-center items-center h-screen bg-background">
//       <form
//         onSubmit={handleSubmit}
//         className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md"
//       >
//         <h1 className="text-2xl font-bold mb-6 text-primary text-center">
//           InsightEd
//         </h1>

//         <label className="block mb-2 font-medium text-gray-700">Username</label>
//         <input
//           type="text"
//           className="w-full p-2 border rounded mb-4"
//           value={username}
//           onChange={(e) => setUsername(e.target.value)}
//           required
//         />

//         <label className="block mb-2 font-medium text-gray-700">Password</label>
//         <div className="relative">
//           <input
//             type={showPassword ? "text" : "password"}
//             className="w-full p-2 border rounded mb-2"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             required
//           />
//           <button
//             type="button"
//             className="absolute right-2 top-2 text-sm text-primary"
//             onClick={() => setShowPassword(!showPassword)}
//           >
//             {showPassword ? "Hide" : "Show"}
//           </button>
//         </div>

//         {error && <p className="text-red-600 mb-2">{error}</p>}

//         <button
//           type="submit"
//           className="w-full bg-primary text-white py-2 rounded hover:bg-secondary transition disabled:opacity-50"
//           disabled={loading}
//         >
//           {loading ? "Logging in..." : "Login"}
//         </button>

//         <p className="text-right mt-2 text-sm">
//           <Link to="/forgot-password" className="text-blue-700 hover:underline">
//             Forget Password?
//           </Link>
//         </p>
//       </form>
//     </div>
//   );
// }

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { loginUserThunk } from "../features/authSlice";

export default function LoginForm() {
  const dispatch = useDispatch();
  const { error, loading } = useSelector((state) => state.auth);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUserThunk({ username, password }));
  };

  return (
    <div className="min-h-screen flex">
      {/* LEFT BRANDING PANEL */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-gray-900 via-black to-gray-800 text-white items-center justify-center">
        <div className="text-center px-12">
          <div className="mb-6 flex justify-center">
            <div className="h-16 w-16 rounded-2xl bg-white/10 flex items-center justify-center">
              {/* Proper Graduation Cap */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-8 w-8 text-white"
              >
                <path d="M12 3L2 8l10 5 9-4.5V15h2V8L12 3z" />
                <path d="M6 11.5V16c0 1.657 2.686 3 6 3s6-1.343 6-3v-4.5l-6 3-6-3z" />
              </svg>
            </div>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight mb-3">
            InsightED
          </h1>
          <p className="text-gray-300 text-lg leading-relaxed">
            Empowering education through data-driven insights.
          </p>
        </div>
      </div>

      {/* RIGHT LOGIN FORM */}
      <div className="flex w-full lg:w-1/2 items-center justify-center bg-white px-6">
        <div className="w-full max-w-md">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back
          </h2>
          <p className="text-gray-500 mb-8">
            Please enter your details to sign in.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5
                           font-medium tracking-wide text-gray-900
                           placeholder-gray-400
                           focus:ring-2 focus:ring-gray-900 focus:outline-none"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 pr-14
                             font-medium tracking-wide text-gray-900
                             placeholder-gray-400
                             focus:ring-2 focus:ring-gray-900 focus:outline-none"
                />

                {/* Eye Icon Toggle */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2
                             text-gray-500 hover:text-gray-900 transition"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    // Eye Off
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 3l18 18"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10.58 10.58A3 3 0 0012 15a3 3 0 002.42-4.42"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6.223 6.223C4.59 7.522 3.25 9.308 2.458 12c1.274 4.057 5.064 7 9.542 7 1.55 0 3.03-.363 4.347-1.01"
                      />
                    </svg>
                  ) : (
                    // Eye
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="text-right">
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-gray-500 hover:text-gray-900 hover:underline transition"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Error */}
            {error && (
              <p className="text-red-600 text-sm font-medium">{error}</p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gray-900 text-white py-2.5
                         font-semibold tracking-wide
                         hover:bg-black transition disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in to Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
