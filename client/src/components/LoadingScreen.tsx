import { motion } from "framer-motion";
import { Share2 } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";

export default function LoadingScreen() {
  const { theme } = useTheme();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: "easeOut",
      },
    },
  };

  const nodeVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: {
        duration: 0.6,
        ease: "backOut",
      },
    },
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className={`fixed inset-0 flex items-center justify-center z-50 ${
        theme === "dark"
          ? "bg-gradient-to-br from-slate-900 via-emerald-900 to-slate-900"
          : "bg-gradient-to-br from-white via-emerald-50 to-white"
      }`}
    >
      {/* Animated Background Blobs */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className={`absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-3xl opacity-20 ${
            theme === "dark" ? "bg-emerald-500" : "bg-emerald-300"
          }`}
        />
        <motion.div
          animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className={`absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full blur-3xl opacity-20 ${
            theme === "dark" ? "bg-teal-500" : "bg-teal-300"
          }`}
        />
      </div>

      {/* Main Content */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex flex-col items-center gap-8 relative z-10"
      >
        {/* Logo and Title */}
        <motion.div variants={itemVariants} className="text-center">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className={`w-16 h-16 rounded-lg flex items-center justify-center mb-4 mx-auto shadow-lg ${
              theme === "dark" ? "bg-emerald-800" : "bg-emerald-600"
            }`}
          >
            <Share2 className="w-8 h-8 text-white" />
          </motion.div>
          <h1
            className={`text-3xl md:text-4xl font-bold ${
              theme === "dark" ? "text-white" : "text-slate-900"
            }`}
          >
            Heritage Tree
          </h1>
        </motion.div>

        {/* Family Tree Animation */}
        <motion.div variants={itemVariants} className="flex flex-col items-center gap-6">
          <div className="relative w-48 h-48">
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full"
            >
              {/* Trunk and Branches */}
              <path
                d="M 100 180 Q 100 140 70 120 M 100 180 Q 100 140 130 120 M 70 120 Q 40 100 20 80 M 130 120 Q 160 100 180 80"
                stroke={theme === "dark" ? "#10b981" : "#059669"}
                strokeWidth="2.5"
                fill="none"
                opacity="0.6"
              />

              {/* Root node */}
              <motion.circle
                cx="100"
                cy="180"
                r="8"
                fill={theme === "dark" ? "#10b981" : "#059669"}
                animate={{ r: [8, 10, 8] }}
                transition={{ duration: 2, repeat: Infinity }}
              />

              {/* Branch nodes */}
              {[
                { x: 20, y: 80 },
                { x: 70, y: 120 },
                { x: 130, y: 120 },
                { x: 180, y: 80 },
              ].map((pos, i) => (
                <motion.circle
                  key={i}
                  cx={pos.x}
                  cy={pos.y}
                  r="6"
                  fill={theme === "dark" ? "#6ee7b7" : "#5eead4"}
                  animate={{ r: [6, 8, 6], opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 2 + i * 0.2, repeat: Infinity }}
                />
              ))}

              {/* Leaf nodes */}
              {[
                { x: 10, y: 60 },
                { x: 40, y: 50 },
                { x: 60, y: 100 },
                { x: 100, y: 40 },
                { x: 140, y: 100 },
                { x: 160, y: 50 },
                { x: 190, y: 60 },
              ].map((pos, i) => (
                <motion.circle
                  key={i}
                  cx={pos.x}
                  cy={pos.y}
                  r="4"
                  fill={theme === "dark" ? "#a7f3d0" : "#2dd4bf"}
                  variants={nodeVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.1 * i }}
                />
              ))}
            </svg>
          </div>

          {/* Loading Text with Dots */}
          <div className="flex items-center gap-2">
            <p
              className={`text-lg font-semibold ${
                theme === "dark" ? "text-emerald-300" : "text-emerald-600"
              }`}
            >
              Loading
            </p>
            <motion.div
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 1.4, repeat: Infinity }}
              className={`flex gap-1.5 ${
                theme === "dark" ? "text-emerald-300" : "text-emerald-600"
              }`}
            >
              <motion.span
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, delay: 0 }}
              >
                .
              </motion.span>
              <motion.span
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, delay: 0.2 }}
              >
                .
              </motion.span>
              <motion.span
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, delay: 0.4 }}
              >
                .
              </motion.span>
            </motion.div>
          </div>
        </motion.div>

        {/* Tagline */}
        <motion.div variants={itemVariants} className="text-center">
          <p
            className={`text-sm md:text-base ${
              theme === "dark"
                ? "text-slate-300"
                : "text-slate-600"
            }`}
          >
            Uncover your roots, build your legacy
          </p>
        </motion.div>

        {/* Progress Bar */}
        <motion.div
          variants={itemVariants}
          className={`w-48 h-1.5 rounded-full overflow-hidden ${
            theme === "dark" ? "bg-slate-700" : "bg-slate-300"
          }`}
        >
          <motion.div
            animate={{ scaleX: [0, 1, 0] }}
            transition={{ 
              duration: 2.5, 
              repeat: Infinity, 
              ease: "easeInOut",
              times: [0, 0.85, 1]
            }}
            className={`h-full w-full rounded-full origin-left ${
              theme === "dark"
                ? "bg-gradient-to-r from-emerald-400 to-emerald-500"
                : "bg-gradient-to-r from-emerald-500 to-emerald-600"
            }`}
          />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
