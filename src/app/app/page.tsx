"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Uploaded = { name: string; url: string };

export default function AppPage() {
    const supabase = useMemo(() => createClient(), []);
    const [email, setEmail] = useState<string | null>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const [uploaded, setUploaded] = useState<Uploaded[]>([]);
    const [status, setStatus] = useState("");

    useEffect(() => {
        async function init() {
        const { data } = await supabase.auth.getUser();
        const userEmail = data.user?.email ?? null;
        setEmail(userEmail);
        if (!userEmail) window.location.href = "/login";
        }
        init();
    }, [supabase]);

    async function signOut() {
        await supabase.auth.signOut();
        window.location.href = "/login";
    }

    function onPick(e: React.ChangeEvent<HTMLInputElement>) {
        const list = Array.from(e.target.files ?? []);
        setFiles(list.slice(0, 5)); // 最多 5 张
        setUploaded([]);
        setStatus("");
    }

    async function uploadAndCreateRun() {
        setBusy(true);
        setStatus("");
        setUploaded([]);

        // 1) 获取用户
        const { data: userData, error: userErr } = await supabase.auth.getUser();
        const user = userData.user;
        if (userErr || !user) {
        setStatus("Not logged in.");
        setBusy(false);
        return;
        }

        if (files.length === 0) {
        setStatus("Please choose 1–5 images.");
        setBusy(false);
        return;
        }

        // 2) 新建 run
        const { data: runRow, error: runErr } = await supabase
        .from("runs")
        .insert({ user_id: user.id })
        .select()
        .single();

        if (runErr || !runRow) {
        setStatus(`Create run failed: ${runErr?.message ?? "unknown"}`);
        setBusy(false);
        return;
        }

        const runId = runRow.id as string;

        // 3) 逐个上传图片到 Storage + 插入 run_images
        const results: Uploaded[] = [];

        for (const f of files) {
        const ext = f.name.split(".").pop() || "jpg";
        const filename = `${crypto.randomUUID()}.${ext}`;
        const path = `${user.id}/${runId}/${filename}`;

        const { error: upErr } = await supabase.storage
            .from("dog-images")
            .upload(path, f, { upsert: false });

        if (upErr) {
            setStatus(`Upload failed: ${upErr.message}`);
            setBusy(false);
            return;
        }

        const { error: imgErr } = await supabase
            .from("run_images")
            .insert({ run_id: runId, user_id: user.id, storage_path: path });

        if (imgErr) {
            setStatus(`DB insert failed: ${imgErr.message}`);
            setBusy(false);
            return;
        }

        // 这里先用本地预览展示（因为 bucket 是 private，暂时不取 public url）
        results.push({ name: f.name, url: URL.createObjectURL(f) });
        }

        setUploaded(results);
        setStatus(`✅ Uploaded ${results.length} image(s). Run created: ${runId}`);
        setBusy(false);
    }

    return (
        <main style={{ maxWidth: 900, margin: "80px auto", padding: 20 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700 }}>DogID 🐶</h1>

        <p style={{ marginTop: 16 }}>
            Logged in as: <strong>{email ?? "..."}</strong>
        </p>

        <button
            onClick={signOut}
            style={{
            marginTop: 14,
            padding: "10px 16px",
            borderRadius: 8,
            border: "1px solid black",
            fontWeight: 600,
            }}
        >
            Sign out
        </button>

        <div style={{ marginTop: 28, padding: 16, border: "1px solid #ddd", borderRadius: 12 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Upload dog photos</h2>
            <p style={{ marginTop: 6, opacity: 0.8 }}>Choose 1–5 images (jpg/png).</p>

            <input
            type="file"
            accept="image/*"
            multiple
            onChange={onPick}
            style={{ marginTop: 12 }}
            />

            <div style={{ marginTop: 12 }}>
            <button
                onClick={uploadAndCreateRun}
                disabled={busy || files.length === 0}
                style={{
                padding: "10px 16px",
                borderRadius: 8,
                border: "1px solid black",
                fontWeight: 600,
                opacity: busy ? 0.7 : 1,
                }}
            >
                {busy ? "Uploading..." : "Create run + upload"}
            </button>
            </div>

            {status ? <p style={{ marginTop: 10 }}>{status}</p> : null}

            {uploaded.length > 0 ? (
            <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                {uploaded.map((u) => (
                <div key={u.url} style={{ border: "1px solid #eee", borderRadius: 10, padding: 8 }}>
                    <img src={u.url} alt={u.name} style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 8 }} />
                    <div style={{ marginTop: 6, fontSize: 12, opacity: 0.8 }}>{u.name}</div>
                </div>
                ))}
            </div>
            ) : null}
        </div>
        </main>
    );
}