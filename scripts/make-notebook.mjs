// Builds notebook/Offline_Writer.ipynb. Run: node scripts/make-notebook.mjs
// The notebook is generated, never hand-edited, so its JSON is always valid.
import { writeFileSync, mkdirSync } from 'node:fs';

const APP_URL = process.env.APP_URL ?? 'https://offline-writer.example';

const intro = `# Offline Writer: start a session
1. In the menu choose **Runtime, then Change runtime type, then T4 GPU**, and save.
2. Pick where your model comes from in cell 1.
3. Choose **Runtime, then Run all**. Allow Google Drive if asked (only needed for the Drive option).
4. After about a minute, tap **Open in Offline Writer** at the bottom of cell 2.

Free sessions end after a long pause. Your drafts stay in the app, on your device.`;

export const cell1 = `#@title 1. Choose your model
MODEL_SOURCE = "Google Drive" #@param ["Google Drive", "Hugging Face link"]
DRIVE_MODEL = "Llama-3-Lumimaid-8B-v0.1.q4_k_m.gguf" #@param ["Llama-3-Lumimaid-8B-v0.1.q4_k_m.gguf", "L3-8B-Stheno-v3.2-IQ4_XS-imat.gguf", "gemma-3-4b-it-abliterated-q4_k_m.gguf", "dolphin-2.9.4-llama3.1-8b-IQ2_M.gguf"]
HUGGING_FACE_LINK = "" #@param {type:"string"}
CONTEXT_SIZE = 8192 #@param [4096, 8192, 16384]
APP_URL = "${APP_URL}" #@param {type:"string"}
`;

export const cell2 = `#@title 2. Start the session
import os, re, shutil, subprocess, sys, urllib.parse, urllib.request

KOBOLD_URL = "https://github.com/LostRuins/koboldcpp/releases/latest/download/koboldcpp-linux-x64"
NEEDS_GPU = True   # tests on a computer without a GPU turn this off
GPU_ARGS = ["--usecuda", "--gpulayers", "99"]
LOCAL_DIR = "/content"

def fail(text):
    raise SystemExit("\\n" + text)

def check_gpu():
    if NEEDS_GPU and (shutil.which("nvidia-smi") is None or subprocess.run(["nvidia-smi", "-L"], capture_output=True).returncode != 0):
        fail("No GPU found. Choose Runtime, then Change runtime type, then T4 GPU, save, and run again.")

def get_model():
    if MODEL_SOURCE == "Google Drive":
        from google.colab import drive
        drive.mount("/content/drive")
        src = f"/content/drive/MyDrive/Models/{DRIVE_MODEL}"
        if not os.path.exists(src):
            fail(f"Could not find {DRIVE_MODEL} in the Models folder of your Google Drive. Check the folder name and the file name.")
        dest = os.path.join(LOCAL_DIR, DRIVE_MODEL)
        if not os.path.exists(dest):
            print("Copying the model to the session (1 to 2 minutes)...")
            shutil.copy(src, dest)
        return dest
    link = HUGGING_FACE_LINK.strip().replace("/blob/", "/resolve/")
    if not link.startswith("https://huggingface.co/") or ".gguf" not in link:
        fail("Paste a link to a .gguf file on huggingface.co, for example https://huggingface.co/.../model.Q4_K_M.gguf")
    name = os.path.basename(urllib.parse.urlparse(link).path)
    dest = os.path.join(LOCAL_DIR, name)
    if not os.path.exists(dest):
        print(f"Downloading {name} (this happens on Google's side and uses none of your mobile data)...")
        subprocess.run(["curl", "-L", "--fail", "-o", dest, link], check=True)
    return dest

def get_kobold():
    path = os.path.join(LOCAL_DIR, "koboldcpp")
    if not os.path.exists(path):
        print("Downloading KoboldCpp...")
        urllib.request.urlretrieve(KOBOLD_URL, path)
        os.chmod(path, 0o755)
    return path

def show_link(session_url):
    link = f"{APP_URL.rstrip('/')}/?s={urllib.parse.quote(session_url, safe='')}"
    print("\\nSession link:", session_url)
    try:
        from IPython.display import HTML, display
        display(HTML(f'<p style="font-size:20px;margin:16px 0"><a href="{link}" target="_blank">Open in Offline Writer</a></p>'))
    except ImportError:
        print("Open in Offline Writer:", link)

check_gpu()
model = get_model()
kobold = get_kobold()
print("Starting the model...")
proc = subprocess.Popen(
    [kobold, "--model", model, "--contextsize", str(CONTEXT_SIZE), "--remotetunnel", "--skiplauncher", "--quiet"] + GPU_ARGS,
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
    env={**os.environ, "PYTHONUNBUFFERED": "1"},   # without this the link only appears when the buffer fills
)
shown = False
try:
    for line in proc.stdout:
        print(line, end="", flush=True)
        if "Could not create cloudflare tunnel" in line:
            print("\\nThe link could not be created this time. Press Stop, wait a few seconds, then run cell 2 again.")
        match = re.search(r"https://[a-z0-9-]+\\.trycloudflare\\.com", line)
        if match and "tunnel is ready" in line and not shown:
            shown = True
            show_link(match.group(0))
finally:
    proc.terminate()
`;

const nb = {
  nbformat: 4,
  nbformat_minor: 0,
  metadata: {
    accelerator: 'GPU',
    colab: { gpuType: 'T4', provenance: [], name: 'Offline_Writer.ipynb' },
    kernelspec: { display_name: 'Python 3', name: 'python3' },
    language_info: { name: 'python' },
  },
  cells: [
    {
      cell_type: 'markdown',
      metadata: {},
      source: intro.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)),
    },
    {
      cell_type: 'code',
      metadata: { cellView: 'form' },
      execution_count: null,
      outputs: [],
      source: cell1.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)),
    },
    {
      cell_type: 'code',
      metadata: { cellView: 'form' },
      execution_count: null,
      outputs: [],
      source: cell2.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)),
    },
  ],
};

if (process.argv[1].endsWith('make-notebook.mjs')) {
  mkdirSync('notebook', { recursive: true });
  writeFileSync('notebook/Offline_Writer.ipynb', JSON.stringify(nb, null, 1) + '\n');
  console.log('Wrote notebook/Offline_Writer.ipynb');
}
