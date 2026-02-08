import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Loader2, MessageCircleHeart } from "lucide-react";
import { motion } from "framer-motion";
import { z } from "zod";

const loginSchema = insertUserSchema.omit({ avatar: true });
type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const { login } = useAuth();
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
    } catch (error: any) {
      form.setError("root", { message: error.message });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-vibey p-4 transition-colors duration-500">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white/80 dark:bg-black/40 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl border border-white/20 dark:border-white/10 overflow-hidden"
      >
        <div className="p-8 md:p-10">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-tr from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 mb-4 transform -rotate-6">
              <MessageCircleHeart className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">Welcome Back</h1>
            <p className="text-muted-foreground mt-2">Sign in to continue chatting</p>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium ml-1">Username</label>
              <input
                {...form.register("username")}
                className="w-full px-4 py-3 rounded-xl bg-muted/30 border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                placeholder="Enter your username"
              />
              {form.formState.errors.username && (
                <p className="text-destructive text-xs ml-1">{form.formState.errors.username.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium ml-1">Password</label>
              <input
                {...form.register("password")}
                type="password"
                className="w-full px-4 py-3 rounded-xl bg-muted/30 border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                placeholder="••••••••"
              />
              {form.formState.errors.password && (
                <p className="text-destructive text-xs ml-1">{form.formState.errors.password.message}</p>
              )}
            </div>

            {form.formState.errors.root && (
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm text-center">
                {form.formState.errors.root.message}
              </div>
            )}

            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-muted-foreground text-sm">
              Don't have an account?{" "}
              <Link href="/register" className="text-primary font-semibold hover:underline">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
