"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
    const supabase = createClient();
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    async function handleLogin() {
        setLoading(true);
        setMessage("");

        const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
        });

        if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
        }

        setMessage("Check your email for the login link.");
        setLoading(false);
    }

    return (
        <main style={{ maxWidth: 500, margin: "100px auto", padding: 20 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700 }}>DogID Login</h1>

        <div style={{ marginTop: 20 }}>
            <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
                width: "100%",
                padding: 10,
                borderRadius: 8,
                border: "1px solid #ccc",
            }}
            />
        </div>

        <button
            onClick={handleLogin}
            disabled={!email || loading}
            style={{
            marginTop: 16,
            padding: "10px 16px",
            borderRadius: 8,
            border: "1px solid black",
            fontWeight: 600,
            }}
        >
            {loading ? "Sending..." : "Send Magic Link"}
        </button>

        {message && (
            <p style={{ marginTop: 16 }}>
            {message}
            </p>
        )}
        </main>
    );
}