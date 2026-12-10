import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import useAuthStore from "../store/authStore";

const GOOGLE_OAUTH_URL = "http://localhost:5001/api/oauth/google";

const authFormSchema = z
  .object({
    mode: z.enum(["login", "register"]),
    name: z.string(),
    email: z.string().trim().email("Enter a valid email address."),
    password: z.string().min(1, "Password is required."),
    confirmPassword: z.string(),
    address: z.string(),
  })
  .superRefine((values, context) => {
    if (values.mode !== "register") return;

    if (!values.name.trim()) {
      context.addIssue({
        code: "custom",
        path: ["name"],
        message: "Name is required.",
      });
    }

    if (!values.address.trim()) {
      context.addIssue({
        code: "custom",
        path: ["address"],
        message: "Address is required.",
      });
    }

    if (values.password.length < 8) {
      context.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password must be at least 8 characters.",
      });
    }

    if (!values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Please confirm your password.",
      });
    } else if (values.password !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

type AuthFormValues = z.infer<typeof authFormSchema>;

const Login = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");

  // Zustand authentication
  const loginUser = useAuthStore((state) => state.login);
  const registerUser = useAuthStore((state) => state.register);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register: registerField,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authFormSchema),
    defaultValues: {
      mode: "login",
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      address: "",
    },
  });

  const changeMode = (nextMode: AuthFormValues["mode"]) => {
    setMode(nextMode);
    setValue("mode", nextMode);
    setServerError("");
    clearErrors();
  };

  const handleValidSubmit = async (values: AuthFormValues) => {
    setServerError("");
    try {
      const result =
        values.mode === "login"
          ? await loginUser(values.email, values.password)
          : await registerUser(
              values.name.trim(),
              values.email,
              values.password,
              values.address.trim(),
            );

      if (result.success) {
        navigate("/");
      } else {
        setServerError(result.message || "Authentication failed.");
      }
    } catch {
      setServerError("Something went wrong. Please try again.");
    }
  };

  return (
    <section className="flex min-h-[80vh] items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-sm sm:p-8">
        {/* TITLE */}
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {mode === "login" ? "Welcome Back" : "Create Account"}
        </h1>

        <p className="mt-2 text-gray-500">
          {mode === "login"
            ? "Sign in to your account"
            : "Create your account to get started"}
        </p>

        {/* LOGIN / REGISTER TABS */}
        <div className="mt-6 flex rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => changeMode("login")}
            className={`w-1/2 rounded-md py-2 font-medium transition ${
              mode === "login" ? "bg-white shadow" : "text-gray-500"
            }`}
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => changeMode("register")}
            className={`w-1/2 rounded-md py-2 font-medium transition ${
              mode === "register" ? "bg-white shadow" : "text-gray-500"
            }`}
          >
            Register
          </button>
        </div>

        {/* ERROR */}
        {serverError && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {serverError}
          </p>
        )}

        {/* FORM */}
        <form
          noValidate
          onSubmit={handleSubmit(handleValidSubmit)}
          className="mt-8 space-y-5"
        >
          <input type="hidden" {...registerField("mode")} />
          {/* NAME - ONLY FOR REGISTER */}
          {mode === "register" && (
            <div className="relative">
              <label className="mb-2 block text-sm font-medium">
                Name
              </label>

              <input
                type="text"
                {...registerField("name")}
                placeholder="Enter your name"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
              />
              {errors.name && (
                <p role="alert" className="mt-1 text-sm text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>
          )}

          {/* EMAIL */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Email
            </label>

            <input
              type="email"
              {...registerField("email")}
              placeholder="Enter your email"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
            {errors.email && (
              <p role="alert" className="mt-1 text-sm text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                Address
              </label>
              <input
                type="text"
                {...registerField("address")}
                placeholder="Enter your delivery address"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
              />
              {errors.address && (
                <p role="alert" className="mt-1 text-sm text-red-600">
                  {errors.address.message}
                </p>
              )}
            </div>
          )}

          {/* PASSWORD */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                {...registerField("password")}
                placeholder={mode === "login" ? "Enter your password" : "Create a password"}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 outline-none focus:border-black"
              />
              {errors.password && (
                <p role="alert" className="mt-1 text-sm text-red-600">
                  {errors.password.message}
                </p>
              )}
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* CONFIRM PASSWORD */}
          {mode === "register" && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                Confirm Password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  {...registerField("confirmPassword")}
                  placeholder="Confirm your password"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 outline-none focus:border-black"
                />
                {errors.confirmPassword && (
                  <p role="alert" className="mt-1 text-sm text-red-600">
                    {errors.confirmPassword.message}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-black px-4 py-3 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <div className="mt-5">
          <a
            href={GOOGLE_OAUTH_URL}
            className="flex w-full items-center justify-center rounded-lg border border-gray-300 px-4 py-3 font-semibold text-gray-800 transition hover:bg-gray-50"
          >
            Continue with Google
          </a>
        </div>

        {/* SWITCH TEXT */}
        <p className="mt-6 text-center text-sm text-gray-600">
          {mode === "login" ? (
            <>
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => changeMode("register")}
                className="font-semibold text-blue-600 hover:underline"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => changeMode("login")}
                className="font-semibold text-blue-600 hover:underline"
              >
                Sign In
              </button>
            </>
          )}
        </p>
      </div>
    </section>
  );
};

export default Login;