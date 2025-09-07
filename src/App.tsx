import React, { useMemo, useState } from "react";
import { Download, Copy, Plus, Trash2, Wand2, Volume2, Video, Settings, RefreshCw } from "lucide-react";

// --- Types -----------------------------------------------------------------

type VoiceStyle = "natural" | "energetic" | "calm" | "warm" | "authoritative" | "whisper";

interface Narration {
  enabled: boolean;
  script: string;
  voice_name: string; // contoh: "id-ID-ArdiNeural" atau preset lain
  style: VoiceStyle;
  speed: number; // 0.5 - 2.0
}

interface Music {
  enabled: boolean;
  mood: string; // contoh: "uplifting pop", "cinematic"
  intensity: "low" | "medium" | "high";
}

interface Sfx {
  enabled: boolean;
  cues: string[]; // contoh: ["whoosh transition @00:00:02", "camera shutter @00:00:06"]
}

interface VisualsGlobal {
  aspect_ratio: "9:16" | "16:9" | "1:1";
  aesthetic: string; // contoh: "realistic, high dynamic range, Indonesia setting"
  camera_language: string; // contoh: "cinematic, shallow depth of field, smooth dolly"
  safety: {
    violence: "none" | "mild";
    nudity: "none";
    copyrighted: "avoid" | "allow";
  };
}

interface Scene {
  id: string;
  title: string;
  duration_sec: number; // rekomendasi Veo 3: 8 detik per scene
  prompt: string; // deskripsi visual
  location: string;
  time_of_day: string; // "pagi", "siang", "sore", "malam"
  camera: string; // shot + movement (e.g., "close-up, gimbal tracking left-to-right")
  actions: string; // apa yang terjadi di scene
  on_screen_text: string; // teks overlay (opsional)
}

interface ProductBlock {
  category: string; // contoh: "sepatu"
  brand: string; // contoh: "Saipul Anuar"
  name: string; // contoh: "Sepatu Lari X1"
  color: string; // contoh: "merah"
  price: string; // contoh: "100000 IDR"
}

interface VeoPrompt {
  veo_version: "3";
  type: "ad" | "music_video" | "ugc" | "promo" | "tutorial" | "story";
  league: string; // contoh: "Indonesia"
  language: "id" | "en";
  product?: ProductBlock;
  promotion_type?: string; // contoh: "affiliate", "brand_awareness"
  visuals: VisualsGlobal;
  scenes: Scene[];
  audio: {
    narration: Narration;
    music: Music;
    sfx: Sfx;
  };
  seed?: number;
  notes?: string;
}

// --- Helpers ----------------------------------------------------------------

const uid = () => Math.random().toString(36).slice(2, 9);

function downloadTextFile(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

// --- Presets ----------------------------------------------------------------

const defaultScene = (): Scene => ({
  id: uid(),
  title: "Scene 1",
  duration_sec: 8,
  prompt:
    "Shot realistis Jakarta. Close-up sepatu merah melangkah di trotoar, depth of field, cahaya pagi hangat, partikel debu halus, tone natural.",
  location: "Jakarta, trotoar kota",
  time_of_day: "pagi",
  camera: "close-up, gimbal tracking, 35mm lens, slow motion 60fps",
  actions: "Model berjalan percaya diri, transisi whoosh ke logo",
  on_screen_text: "DISKON 50% | Hari Ini Saja",
});

const defaultPrompt = (): VeoPrompt => ({
  veo_version: "3",
  type: "promo",
  league: "Indonesia",
  language: "id",
  product: {
    category: "sepatu",
    brand: "",
    name: "",
    color: "merah",
    price: "100000 IDR",
  },
  promotion_type: "affiliate",
  visuals: {
    aspect_ratio: "9:16",
    aesthetic:
      "realistic, high dynamic range, Indonesian setting, accurate skin tones, no watermark, detailed textures",
    camera_language: "cinematic, shallow depth of field, smooth dolly and gimbal",
    safety: { violence: "none", nudity: "none", copyrighted: "avoid" },
  },
  scenes: [defaultScene()],
  audio: {
    narration: {
      enabled: true,
      script:
        "Langkah lebih percaya diri dengan sepatu terbaru. Klik beli sekarang!",
      voice_name: "id-ID-ArdiNeural",
      style: "energetic",
      speed: 1.0,
    },
    music: { enabled: true, mood: "uplifting pop", intensity: "medium" },
    sfx: { enabled: true, cues: ["whoosh transition @00:00:02", "hit @00:00:07"] },
  },
  seed: undefined,
  notes: "Pastikan brand & nama produk diisi sebelum export.",
});

// --- UI Components ----------------------------------------------------------

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white/60 backdrop-blur rounded-2xl shadow p-5 border border-slate-200">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Input({ label, value, onChange, placeholder, type = "text" }: any) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-slate-600">{label}</span>
      <input
        className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-slate-400"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
      />
    </label>
  );
}

function Textarea({ label, value, onChange, placeholder, rows = 3 }: any) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-slate-600">{label}</span>
      <textarea
        className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-slate-400"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
      />
    </label>
  );
}

// --- Main Component ---------------------------------------------------------

export default function Veo3PromptGenerator() {
  const [state, setState] = useState<VeoPrompt>(defaultPrompt());

  const totalDuration = useMemo(() => state.scenes.reduce((a, s) => a + (s.duration_sec || 0), 0), [state.scenes]);

  const json = useMemo(() => {
    // minimal validator + normalizer
    const normalized: VeoPrompt = {
      ...state,
      scenes: state.scenes.map((s) => ({
        ...s,
        duration_sec: clamp(Number(s.duration_sec) || 8, 1, 12), // jaga tetap singkat
      })),
      audio: {
        ...state.audio,
        narration: {
          ...state.audio.narration,
          speed: clamp(Number(state.audio.narration.speed) || 1, 0.5, 2),
        },
      },
    };
    return JSON.stringify(normalized, null, 2);
  }, [state]);

  const addScene = () => {
    setState((prev) => ({
      ...prev,
      scenes: [
        ...prev.scenes,
        {
          ...defaultScene(),
          title: `Scene ${prev.scenes.length + 1}`,
        },
      ],
    }));
  };

  const removeScene = (id: string) => {
    setState((prev) => ({ ...prev, scenes: prev.scenes.filter((s) => s.id !== id) }));
  };

  const shuffleSeed = () => {
    setState((prev) => ({ ...prev, seed: Math.floor(Math.random() * 999999) }));
  };

  const fillSampleAffiliate = () => {
    setState((prev) => ({
      ...prev,
      type: "promo",
      promotion_type: "affiliate",
      product: {
        category: "sepatu",
        brand: "Brand Lokal Keren",
        name: "Runner X1",
        color: "merah",
        price: "299000 IDR",
      },
      scenes: [
        {
          id: uid(),
          title: "Scene 1",
          duration_sec: 8,
          prompt:
            "Close-up sepatu merah menapak di aspal basah, bokeh lampu kota, refleksi, detail tekstur, gaya realis Indonesia.",
          location: "Jakarta - Sudirman",
          time_of_day: "malam",
          camera: "tracking low angle, 50mm lens, slow mo",
          actions: "Model sprint melewati zebra cross, cahaya neon terpantul.",
          on_screen_text: "Voucher AFF50",
        },
        {
          id: uid(),
          title: "Scene 2",
          duration_sec: 8,
          prompt:
            "Medium shot di taman pagi, flare matahari lembut, dedaunan bergerak, warna natural.",
          location: "Taman Menteng",
          time_of_day: "pagi",
          camera: "dolly in, 35mm lens",
          actions: "Model mengikat tali sepatu, senyum, lari ringan.",
          on_screen_text: "Gratis Ongkir",
        },
        {
          id: uid(),
          title: "Scene 3",
          duration_sec: 8,
          prompt:
            "Product hero di atas pedestal semen, kabut tipis, key light kanan, rim light halus, latar bendera merah putih lembut (non-realistis, estetik).",
          location: "Studio",
          time_of_day: "siang",
          camera: "locked, minimal parallax",
          actions: "Slow spin turntable produk.",
          on_screen_text: "Klik Beli Sekarang",
        },
      ],
      audio: {
        narration: {
          enabled: true,
          script:
            "Langkahmu jadi pusat perhatian. Dapatkan Runner X1 sekarang—pakai kode AFF50!",
          voice_name: "id-ID-ArdiNeural",
          style: "energetic",
          speed: 1.05,
        },
        music: { enabled: true, mood: "modern pop upbeat", intensity: "medium" },
        sfx: { enabled: true, cues: ["whoosh @00:00:08", "hit @00:00:16", "riser @00:00:22"] },
      },
      notes: "Teks overlay singkat, hindari logo brand pihak ketiga.",
    }));
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900 p-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        <header className="lg:col-span-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Video className="w-7 h-7" />
            <h1 className="text-2xl font-bold">Veo 3 Prompt Generator</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => downloadTextFile("veo3_prompt.json", json)}
              className="inline-flex items-center gap-2 rounded-2xl border px-4 py-2 shadow-sm hover:shadow bg-white"
            >
              <Download className="w-4 h-4" /> Export JSON
            </button>
            <button
              onClick={() => copyToClipboard(json)}
              className="inline-flex items-center gap-2 rounded-2xl border px-4 py-2 shadow-sm hover:shadow bg-white"
            >
              <Copy className="w-4 h-4" /> Copy JSON
            </button>
          </div>
        </header>

        {/* Left: Form */}
        <div className="space-y-6">
          <Section title="Project Settings" icon={<Settings className="w-5 h-5" />}> 
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-600">Veo Version</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.veo_version}
                  onChange={() => {}}
                >
                  <option value="3">3</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-600">Type</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.type}
                  onChange={(e) => setState({ ...state, type: e.target.value as VeoPrompt["type"] })}
                >
                  <option value="promo">promo</option>
                  <option value="ad">ad</option>
                  <option value="ugc">ugc</option>
                  <option value="tutorial">tutorial</option>
                  <option value="music_video">music_video</option>
                  <option value="story">story</option>
                </select>
              </div>
              <Input label="League" value={state.league} onChange={(v: string) => setState({ ...state, league: v })} placeholder="Indonesia" />
              <div>
                <label className="text-sm text-slate-600">Language</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.language}
                  onChange={(e) => setState({ ...state, language: e.target.value as "id" | "en" })}
                >
                  <option value="id">id</option>
                  <option value="en">en</option>
                </select>
              </div>
              <Input label="Promotion Type" value={state.promotion_type ?? ""} onChange={(v: string) => setState({ ...state, promotion_type: v })} placeholder="affiliate / brand_awareness" />
              <div className="flex items-end">
                <button onClick={fillSampleAffiliate} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 bg-white shadow-sm">
                  <Wand2 className="w-4 h-4" /> Isi Contoh Affiliate
                </button>
              </div>
            </div>
          </Section>

          <Section title="Product" icon={<RefreshCw className="w-5 h-5" />}>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Kategori" value={state.product?.category ?? ""} onChange={(v: string) => setState({ ...state, product: { ...(state.product || ({} as ProductBlock)), category: v } })} placeholder="sepatu" />
              <Input label="Merek / Brand" value={state.product?.brand ?? ""} onChange={(v: string) => setState({ ...state, product: { ...(state.product || ({} as ProductBlock)), brand: v } })} placeholder="contoh: Saipul Anuar" />
              <Input label="Nama Produk" value={state.product?.name ?? ""} onChange={(v: string) => setState({ ...state, product: { ...(state.product || ({} as ProductBlock)), name: v } })} placeholder="Runner X1" />
              <Input label="Warna" value={state.product?.color ?? ""} onChange={(v: string) => setState({ ...state, product: { ...(state.product || ({} as ProductBlock)), color: v } })} placeholder="merah" />
              <Input label="Harga" value={state.product?.price ?? ""} onChange={(v: string) => setState({ ...state, product: { ...(state.product || ({} as ProductBlock)), price: v } })} placeholder="299000 IDR" />
            </div>
          </Section>

          <Section title="Visuals (Global)" icon={<Video className="w-5 h-5" />}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-600">Aspect Ratio</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.visuals.aspect_ratio}
                  onChange={(e) => setState({ ...state, visuals: { ...state.visuals, aspect_ratio: e.target.value as any } })}
                >
                  <option value="9:16">9:16</option>
                  <option value="16:9">16:9</option>
                  <option value="1:1">1:1</option>
                </select>
              </div>
              <Input label="Aesthetic" value={state.visuals.aesthetic} onChange={(v: string) => setState({ ...state, visuals: { ...state.visuals, aesthetic: v } })} placeholder="realistic, HDR, Indonesia setting" />
              <Input label="Camera Language" value={state.visuals.camera_language} onChange={(v: string) => setState({ ...state, visuals: { ...state.visuals, camera_language: v } })} placeholder="cinematic, shallow DOF, dolly" />
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm text-slate-600">Violence</label>
                  <select
                    className="w-full rounded-xl border px-3 py-2"
                    value={state.visuals.safety.violence}
                    onChange={(e) => setState({ ...state, visuals: { ...state.visuals, safety: { ...state.visuals.safety, violence: e.target.value as any } } })}
                  >
                    <option value="none">none</option>
                    <option value="mild">mild</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-slate-600">Nudity</label>
                  <select
                    className="w-full rounded-xl border px-3 py-2"
                    value={state.visuals.safety.nudity}
                    onChange={(e) => setState({ ...state, visuals: { ...state.visuals, safety: { ...state.visuals.safety, nudity: e.target.value as any } } })}
                  >
                    <option value="none">none</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-slate-600">Copyrighted</label>
                  <select
                    className="w-full rounded-xl border px-3 py-2"
                    value={state.visuals.safety.copyrighted}
                    onChange={(e) => setState({ ...state, visuals: { ...state.visuals, safety: { ...state.visuals.safety, copyrighted: e.target.value as any } } })}
                  >
                    <option value="avoid">avoid</option>
                    <option value="allow">allow</option>
                  </select>
                </div>
              </div>
            </div>
          </Section>

          <Section title={`Audio / Suara di Veo 3`} icon={<Volume2 className="w-5 h-5" />}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-600">Narration Enabled</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.audio.narration.enabled ? "yes" : "no"}
                  onChange={(e) => setState({ ...state, audio: { ...state.audio, narration: { ...state.audio.narration, enabled: e.target.value === "yes" } } })}
                >
                  <option value="yes">yes</option>
                  <option value="no">no</option>
                </select>
              </div>
              <Input label="Voice Name" value={state.audio.narration.voice_name} onChange={(v: string) => setState({ ...state, audio: { ...state.audio, narration: { ...state.audio.narration, voice_name: v } } })} placeholder="id-ID-ArdiNeural / id-ID-GadisNeural" />
              <div>
                <label className="text-sm text-slate-600">Voice Style</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.audio.narration.style}
                  onChange={(e) => setState({ ...state, audio: { ...state.audio, narration: { ...state.audio.narration, style: e.target.value as VoiceStyle } } })}
                >
                  <option value="natural">natural</option>
                  <option value="energetic">energetic</option>
                  <option value="calm">calm</option>
                  <option value="warm">warm</option>
                  <option value="authoritative">authoritative</option>
                  <option value="whisper">whisper</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-600">Voice Speed (0.5 - 2.0)</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  type="number"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={state.audio.narration.speed}
                  onChange={(e) => setState({ ...state, audio: { ...state.audio, narration: { ...state.audio.narration, speed: Number(e.target.value) } } })}
                />
              </div>
              <div className="col-span-2">
                <Textarea label="Narration Script (Indonesia)" value={state.audio.narration.script} onChange={(v: string) => setState({ ...state, audio: { ...state.audio, narration: { ...state.audio.narration, script: v } } })} placeholder="Tulis naskah narasi di sini..." rows={4} />
              </div>
              <div>
                <label className="text-sm text-slate-600">Music Enabled</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.audio.music.enabled ? "yes" : "no"}
                  onChange={(e) => setState({ ...state, audio: { ...state.audio, music: { ...state.audio.music, enabled: e.target.value === "yes" } } })}
                >
                  <option value="yes">yes</option>
                  <option value="no">no</option>
                </select>
              </div>
              <Input label="Music Mood" value={state.audio.music.mood} onChange={(v: string) => setState({ ...state, audio: { ...state.audio, music: { ...state.audio.music, mood: v } } })} placeholder="uplifting pop / cinematic / trap" />
              <div>
                <label className="text-sm text-slate-600">Music Intensity</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.audio.music.intensity}
                  onChange={(e) => setState({ ...state, audio: { ...state.audio, music: { ...state.audio.music, intensity: e.target.value as any } } })}
                >
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-600">SFX Enabled</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={state.audio.sfx.enabled ? "yes" : "no"}
                  onChange={(e) => setState({ ...state, audio: { ...state.audio, sfx: { ...state.audio.sfx, enabled: e.target.value === "yes" } } })}
                >
                  <option value="yes">yes</option>
                  <option value="no">no</option>
                </select>
              </div>
              <Textarea label="SFX Cues (pisahkan baris)" value={state.audio.sfx.cues.join("\n")} onChange={(v: string) => setState({ ...state, audio: { ...state.audio, sfx: { ...state.audio.sfx, cues: v.split("\n").map((s) => s.trim()).filter(Boolean) } } })} placeholder={"whoosh @00:00:02\nhit @00:00:07"} rows={3} />
            </div>
          </Section>

          <Section title={`Seed & Notes`} icon={<Settings className="w-5 h-5" />}>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-end gap-2">
                <Input label="Seed (opsional)" value={state.seed ?? ""} onChange={(v: string) => setState({ ...state, seed: v ? Number(v) : undefined })} placeholder="acak" type="number" />
                <button onClick={shuffleSeed} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 bg-white shadow-sm h-[42px]">
                  <RefreshCw className="w-4 h-4" /> Acak
                </button>
              </div>
              <Textarea label="Catatan" value={state.notes ?? ""} onChange={(v: string) => setState({ ...state, notes: v })} placeholder="instruksi tambahan untuk editor / tim" rows={2} />
            </div>
          </Section>
        </div>

        {/* Right: Scenes + JSON Preview */}
        <div className="space-y-6">
          <Section title={`Scenes (${state.scenes.length}) • Total: ${totalDuration}s`} icon={<Video className="w-5 h-5" />}> 
            <div className="flex flex-col gap-4">
              {state.scenes.map((scene, idx) => (
                <div key={scene.id} className="rounded-2xl border p-4 bg-white">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">#{idx + 1}</span>
                      <input
                        className="font-medium outline-none bg-transparent"
                        value={scene.title}
                        onChange={(e) => setState({
                          ...state,
                          scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, title: e.target.value } : s)),
                        })}
                      />
                    </div>
                    <button onClick={() => removeScene(scene.id)} className="text-red-600 hover:text-red-700 inline-flex items-center gap-1">
                      <Trash2 className="w-4 h-4" /> Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-slate-600">Durasi (detik)</label>
                      <input
                        className="w-full rounded-xl border px-3 py-2"
                        type="number"
                        min={1}
                        max={12}
                        value={scene.duration_sec}
                        onChange={(e) => setState({
                          ...state,
                          scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, duration_sec: Number(e.target.value) } : s)),
                        })}
                      />
                    </div>
                    <Input label="Lokasi" value={scene.location} onChange={(v: string) => setState({ ...state, scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, location: v } : s)) })} placeholder="Jakarta, dll" />
                    <Input label="Waktu" value={scene.time_of_day} onChange={(v: string) => setState({ ...state, scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, time_of_day: v } : s)) })} placeholder="pagi/siang/sore/malam" />
                    <Input label="Camera" value={scene.camera} onChange={(v: string) => setState({ ...state, scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, camera: v } : s)) })} placeholder="close-up, dolly, 35mm, slow motion" />
                    <Textarea label="Prompt Visual (deskripsi)" value={scene.prompt} onChange={(v: string) => setState({ ...state, scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, prompt: v } : s)) })} placeholder="Gambarkan apa yang terlihat..." rows={3} />
                    <Textarea label="Aksi / Peristiwa" value={scene.actions} onChange={(v: string) => setState({ ...state, scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, actions: v } : s)) })} placeholder="Apa yang terjadi di scene" rows={3} />
                    <Input label="On-Screen Text" value={scene.on_screen_text} onChange={(v: string) => setState({ ...state, scenes: state.scenes.map((s) => (s.id === scene.id ? { ...s, on_screen_text: v } : s)) })} placeholder="CTA singkat" />
                  </div>
                </div>
              ))}
              <button onClick={addScene} className="inline-flex items-center gap-2 rounded-2xl border px-4 py-2 shadow-sm hover:shadow bg-white self-start">
                <Plus className="w-4 h-4" /> Tambah Scene
              </button>
              <p className="text-xs text-slate-500">Tips: Untuk video panjang, pecah jadi banyak scene (≈8 detik/scene). Script narasi bisa disesuaikan per scene saat editing, namun di Veo 3 gunakan satu blok narasi global untuk TTS otomatis.</p>
            </div>
          </Section>

          <Section title="JSON Preview (Siap Copy-Paste ke Veo 3)" icon={<CodeIcon />}> 
            <pre className="bg-slate-900 text-slate-50 rounded-2xl p-4 overflow-auto max-h-[520px] text-xs leading-relaxed">
{json}
            </pre>
          </Section>
        </div>
      </div>
    </div>
  );
}

function CodeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path fillRule="evenodd" d="M8.22 7.22a.75.75 0 010 1.06L5.56 11l2.66 2.72a.75.75 0 11-1.08 1.04l-3.2-3.27a.75.75 0 010-1.04l3.2-3.27a.75.75 0 011.08 0zm7.56 0a.75.75 0 011.06 0l3.2 3.27a.75.75 0 010 1.04l-3.2 3.27a.75.75 0 11-1.06-1.04L18.44 11l-2.66-2.72a.75.75 0 010-1.06z" clipRule="evenodd" />
    </svg>
  );
}
