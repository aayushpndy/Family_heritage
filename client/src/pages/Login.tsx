import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { ForgotPasswordModal } from "@/components/ForgotPasswordModal";
import { motion } from "framer-motion";
import { Share2, Moon, Sun, AlertCircle, Mail, Lock, ArrowRight, Users, Zap, Shield, CheckCircle } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormData = z.infer<typeof loginSchema>;

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

export default function Login() {
  const [, navigate] = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [loginError, setLoginError] = useState<string>("");
  const [showLoadingSuccess, setShowLoadingSuccess] = useState(false);

  useEffect(() => {
    if (isAuthenticated && showLoadingSuccess) {
      const timer = setTimeout(() => {
        navigate("/");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, showLoadingSuccess, navigate]);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setLoginError("");
      await login.mutateAsync(data);
      setShowLoadingSuccess(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      setLoginError(message);
    }
  };

  return (
    <div className={`min-h-screen w-full flex overflow-hidden ${
      theme === "dark" ? "bg-slate-900" : "bg-white"
    }`}>
      {/* Theme Toggle */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={toggleTheme}
        className={`fixed top-6 right-6 p-3 rounded-full border z-50 transition-all ${
          theme === "dark"
            ? "border-emerald-700 bg-emerald-900/50 hover:bg-emerald-800/50 text-emerald-300"
            : "border-emerald-300 bg-white/50 hover:bg-white/80 text-emerald-600"
        }`}
        aria-label="Toggle theme"
      >
        {theme === "light" ? (
          <Moon className="w-5 h-5" />
        ) : (
          <Sun className="w-5 h-5" />
        )}
      </motion.button>

      {/* Left Side - Illustration & Tagline */}
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className={`hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-12 relative overflow-hidden ${
          theme === "dark"
            ? "bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900"
            : "bg-gradient-to-br from-emerald-800 via-teal-700 to-emerald-900"
        }`}
      >
        {/* Animated Background Blobs */}
        <div className="absolute inset-0 opacity-20">
          <motion.div 
            animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-20 left-20 w-96 h-96 bg-emerald-300 rounded-full blur-3xl"
          />
          <motion.div 
            animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute bottom-20 right-20 w-96 h-96 bg-teal-300 rounded-full blur-3xl"
          />
          <motion.div 
            animate={{ x: [0, 30, 0], y: [0, -50, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute top-1/2 left-1/2 w-64 h-64 bg-emerald-200 rounded-full blur-3xl opacity-30"
          />
        </div>

        {/* Floating Particles */}
        <div className="absolute inset-0">
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-emerald-300 rounded-full opacity-60"
              animate={{
                y: [0, -300, 0],
                x: Math.sin(i) * 100,
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 8 + i,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
            />
          ))}
        </div>

        {/* Feature Badges */}
        <div className="absolute top-1/4 space-y-4 w-full max-w-xs px-8">
          {[
            { icon: Users, text: "Connect Generations", color: "emerald" },
            { icon: Zap, text: "Discover Stories", color: "teal" },
            { icon: Shield, text: "Secure & Private", color: "emerald" },
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 + index * 0.2 }}
              whileHover={{ scale: 1.05, x: 10 }}
              className={`flex items-center gap-3 bg-white/10 backdrop-blur-md rounded-lg p-3 border border-white/20 hover:border-${feature.color}-300 transition-all`}
            >
              <feature.icon className="w-5 h-5 text-white flex-shrink-0" />
              <span className="text-sm text-white font-medium">{feature.text}</span>
            </motion.div>
          ))}
        </div>

        {/* Family Tree SVG Illustration with Enhanced Glow */}
        <div className="relative z-10 mb-8">
          <motion.div
            animate={{ boxShadow: ["0 0 20px rgba(16, 185, 129, 0.3)", "0 0 40px rgba(16, 185, 129, 0.6)", "0 0 20px rgba(16, 185, 129, 0.3)"] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="rounded-full"
          >
            <motion.svg
              animate={{ y: [0, -15, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              viewBox="0 0 400 500"
              className="w-80 h-96"
            >
              {/* Trunk and Branches */}
              <path
                d="M 200 450 Q 200 350 150 300 M 200 450 Q 200 350 250 300 M 150 300 Q 100 250 50 200 M 250 300 Q 300 250 350 200 M 150 300 Q 150 250 100 180 M 250 300 Q 250 250 300 180 M 50 200 Q 20 150 10 100 M 350 200 Q 380 150 390 100"
                stroke="#86efac"
                strokeWidth="3"
                fill="none"
                opacity="0.6"
              />

              {/* Root nodes */}
              <motion.circle 
                cx="200" 
                cy="450" 
                r="12" 
                fill="#22c55e"
                animate={{ r: [12, 14, 12] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              />

              {/* Branch nodes with staggered animations */}
              {[
                { x: 50, y: 200 },
                { x: 350, y: 200 },
                { x: 100, y: 180 },
                { x: 150, y: 300 },
                { x: 250, y: 300 },
                { x: 300, y: 180 },
              ].map((pos, i) => (
                <motion.circle 
                  key={i} 
                  cx={pos.x} 
                  cy={pos.y} 
                  r="10" 
                  fill="#10b981" 
                  opacity="0.8"
                  animate={{ r: [10, 12, 10], opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 2 + i * 0.3, repeat: Infinity }}
                />
              ))}

              {/* Leaf nodes with pulse animation */}
              {[
                { x: 10, y: 100 },
                { x: 80, y: 80 },
                { x: 120, y: 120 },
                { x: 200, y: 80 },
                { x: 280, y: 120 },
                { x: 320, y: 80 },
                { x: 390, y: 100 },
              ].map((pos, i) => (
                <motion.circle 
                  key={i} 
                  cx={pos.x} 
                  cy={pos.y} 
                  r="8" 
                  fill="#6ee7b7" 
                  opacity="0.9"
                  animate={{ scale: [1, 1.3, 1], opacity: [0.9, 1, 0.9] }}
                  transition={{ duration: 1.5 + i * 0.2, repeat: Infinity, delay: i * 0.1 }}
                />
              ))}
            </motion.svg>
          </motion.div>
        </div>

        {/* Animated Divider */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="h-1 w-24 bg-gradient-to-r from-emerald-300 via-teal-300 to-emerald-300 rounded-full mb-8 origin-center"
        />

        {/* Tagline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-center relative z-10"
        >
          <motion.h2 
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight"
          >
            UNCOVER YOUR ROOTS,
          </motion.h2>
          <motion.h2 
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 3, repeat: Infinity, delay: 0.2 }}
            className="text-4xl md:text-5xl font-bold text-emerald-200 mb-8"
          >
            BUILD YOUR LEGACY.
          </motion.h2>

          {/* Stats Below Tagline */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex justify-center gap-8 mb-8"
          >
            {[
              { number: "50K+", label: "Families" },
              { number: "2M+", label: "Ancestors" },
            ].map((stat, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.1 }}
                className="text-center"
              >
                <p className="text-2xl font-bold text-emerald-300">{stat.number}</p>
                <p className="text-xs text-emerald-100">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={() => navigate("/register")}
              className="border-emerald-300 text-emerald-100 hover:bg-emerald-700/50 px-8 py-2 text-lg font-semibold bg-emerald-700/30 backdrop-blur-md"
            >
              Explore Ancestry
            </Button>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Right Side - Login Form */}
      <motion.div
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className={`w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 ${
          theme === "dark"
            ? "bg-gradient-to-br from-slate-800 to-slate-900"
            : "bg-gradient-to-br from-amber-50 to-white"
        }`}
      >
        <div className="w-full max-w-md">
          {/* Header */}
          <motion.div variants={itemVariants} className="mb-8 text-center">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 mx-auto shadow-lg ${
              theme === "dark"
                ? "bg-emerald-800"
                : "bg-emerald-600"
            }`}>
              <Share2 className="w-6 h-6 text-white" />
            </div>
            <h1 className={`text-2xl font-bold ${
              theme === "dark" ? "text-white" : "text-slate-900"
            }`}>
              Heritage Tree
            </h1>
          </motion.div>

          {/* Title */}
          <motion.h2
            variants={itemVariants}
            className={`text-2xl font-bold text-center mb-2 ${
              theme === "dark" ? "text-white" : "text-slate-900"
            }`}
          >
            Welcome Back
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className={`text-center text-sm mb-6 ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Sign in to your family tree
          </motion.p>

          {/* Error Alert */}
          {loginError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4"
            >
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{loginError}</AlertDescription>
              </Alert>
            </motion.div>
          )}

          {/* Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* Email Field */}
              <motion.div variants={itemVariants}>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={`flex items-center gap-2 ${
                        theme === "dark" ? "text-slate-200" : "text-slate-700"
                      }`}>
                        <Mail className="w-4 h-4" />
                        Email
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="you@example.com"
                          {...field}
                          className={`${
                            theme === "dark"
                              ? "bg-slate-700/50 border-slate-600 text-white"
                              : "bg-white border-emerald-300 text-slate-900"
                          }`}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              {/* Password Field */}
              <motion.div variants={itemVariants}>
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={`flex items-center gap-2 ${
                        theme === "dark" ? "text-slate-200" : "text-slate-700"
                      }`}>
                        <Lock className="w-4 h-4" />
                        Password
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          {...field}
                          className={`${
                            theme === "dark"
                              ? "bg-slate-700/50 border-slate-600 text-white"
                              : "bg-white border-emerald-300 text-slate-900"
                          }`}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              {/* Forgot Password Link */}
              <motion.div variants={itemVariants} className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  className={`h-auto p-0 text-xs ${
                    theme === "dark"
                      ? "text-slate-400 hover:text-emerald-400"
                      : "text-emerald-600 hover:text-emerald-700"
                  }`}
                  onClick={() => setShowForgotPassword(true)}
                >
                  Forgot Password?
                </Button>
              </motion.div>

              {/* Sign In Button */}
              <motion.div
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  type="submit"
                  disabled={login.isPending}
                  className={`w-full py-2.5 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2 shadow-lg ${
                    theme === "dark"
                      ? "bg-emerald-700 hover:bg-emerald-600"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {login.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-transparent border-t-white rounded-full animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </motion.div>
            </form>
          </Form>

          {/* Divider */}
          <motion.div
            variants={itemVariants}
            className={`my-6 h-px ${
              theme === "dark" ? "bg-slate-700/50" : "bg-slate-200/50"
            }`}
          />

          {/* Sign Up Link */}
          <motion.div variants={itemVariants} className="text-center">
            <p className={`text-sm mb-3 ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}>
              Don't have an account?
            </p>
            <Button
              variant="outline"
              className={`w-full ${
                theme === "dark"
                  ? "border-emerald-700 hover:bg-emerald-900/30 text-emerald-200"
                  : "border-emerald-600 hover:bg-emerald-50 text-emerald-700"
              }`}
              onClick={() => navigate("/register")}
            >
              Create Account
            </Button>
          </motion.div>
        </div>
      </motion.div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal 
        isOpen={showForgotPassword} 
        onClose={() => setShowForgotPassword(false)} 
      />

      {/* Loading Overlay */}
      {showLoadingSuccess && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className={`rounded-lg shadow-2xl p-8 text-center max-w-md ${
              theme === "dark" ? "bg-slate-800" : "bg-white"
            }`}
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.6 }}
              className="w-16 h-16 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 flex items-center justify-center mx-auto mb-4"
            >
              <CheckCircle className="w-8 h-8 text-white" />
            </motion.div>
            <h3 className={`text-xl font-bold mb-2 ${
              theme === "dark" ? "text-white" : "text-slate-900"
            }`}>
              Welcome Back!
            </h3>
            <p className={`text-sm mb-6 ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}>
              Loading your family tree...
            </p>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-6 h-6 border-2 border-transparent border-t-emerald-500 rounded-full mx-auto"
            />
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
