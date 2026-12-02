// Builds one notebook per model in notebook/. Run: node scripts/make-notebook.mjs
// The notebooks are generated, never hand-edited, so their JSON is always valid.
// Each one opens in Colab with its model already chosen, so the app's "Open Colab" button is one tap.
import { writeFileSync, mkdirSync } from 'node:fs';

const APP_URL = process.env.APP_URL ?? 'https://novelist.grey-izilein.workers.dev';

const intro = (model, note) => `# Offline Writer: ${model}
Your model is already chosen. ${note}
1. If Colab asks, choose **Runtime, then Change runtime type, then T4 GPU**, and save.
2. Choose **Runtime, then Run all**.
3. After about a minute, tap **Open in Offline Writer** at the bottom of cell 2.

Free sessions end after a long pause. Your drafts stay in the app, on your device.

When you finish, choose **Runtime, then Disconnect and delete runtime**. It stops the GPU meter and saves your free hours.`;

export const cell1 = `#@title 1. Choose your model
MODEL = "Lumimaid 8B" #@param ["Gemma 3 4B", "Lumimaid 8B", "Stheno 8B", "Dolphin 8B", "Other (paste a Hugging Face link below)"]
OTHER_MODEL_LINK = "" #@param {type:"string"}
CONTEXT_SIZE = 8192 #@param [4096, 8192, 16384]
APP_URL = "${APP_URL}" #@param {type:"string"}
`;

export const cell2 = `#@title 2. Start the session
import os, re, shutil, subprocess, urllib.parse, urllib.request

# Add new models here. "drive": True means look in the Models folder of your Google Drive first.
MODELS = {
    "Gemma 3 4B": {
        "file": "gemma-3-4b-it-abliterated-q4_k_m.gguf", "drive": True,
        "hf": "https://huggingface.co/mlabonne/gemma-3-4b-it-abliterated-GGUF/resolve/main/gemma-3-4b-it-abliterated.q4_k_m.gguf",
    },
    "Lumimaid 8B": {
        "file": "Llama-3-Lumimaid-8B-v0.1.q4_k_m.gguf", "drive": False,
        "hf": "https://huggingface.co/NeverSleep/Llama-3-Lumimaid-8B-v0.1-GGUF/resolve/main/Llama-3-Lumimaid-8B-v0.1.q4_k_m.gguf",
    },
    "Stheno 8B": {
        "file": "L3-8B-Stheno-v3.2-IQ4_XS-imat.gguf", "drive": False,
        "hf": "https://huggingface.co/Lewdiculous/L3-8B-Stheno-v3.2-GGUF-IQ-Imatrix/resolve/main/L3-8B-Stheno-v3.2-IQ4_XS-imat.gguf",
    },
    "Dolphin 8B": {
        "file": "dolphin-2.9.4-llama3.1-8b-IQ2_M.gguf", "drive": False,
        "hf": "https://huggingface.co/bartowski/dolphin-2.9.4-llama3.1-8b-GGUF/resolve/main/dolphin-2.9.4-llama3.1-8b-IQ2_M.gguf",
    },
}

KOBOLD_URL = "https://github.com/LostRuins/koboldcpp/releases/latest/download/koboldcpp-linux-x64"
NEEDS_GPU = True   # tests on a computer without a GPU turn this off
GPU_ARGS = ["--usecuda", "--gpulayers", "99"]
LOCAL_DIR = "/content"

def fail(text):
    raise SystemExit("\\n" + text)

def check_gpu():
    if NEEDS_GPU and (shutil.which("nvidia-smi") is None or subprocess.run(["nvidia-smi", "-L"], capture_output=True).returncode != 0):
        fail("No GPU found. Choose Runtime, then Change runtime type, then T4 GPU, save, and run again. If Colab says you have hit a usage limit, Google has paused your free GPU for a while (often 12 to 24 hours). Try again later.")

def from_drive(file):
    try:
        from google.colab import drive
        drive.mount("/content/drive")
    except Exception:
        print("Google Drive was not connected.")
        return None
    src = f"/content/drive/MyDrive/Models/{file}"
    if not os.path.exists(src):
        print(f"{file} is not in the Models folder of your Google Drive.")
        return None
    dest = os.path.join(LOCAL_DIR, file)
    if not os.path.exists(dest):
        print("Copying the model from your Drive (1 to 2 minutes)...")
        shutil.copy(src, dest)
    return dest

def download(link, file):
    link = link.strip().replace("/blob/", "/resolve/")
    if not link.startswith("https://huggingface.co/") or ".gguf" not in link:
        fail("Paste a link to a .gguf file on huggingface.co, for example https://huggingface.co/.../model.Q4_K_M.gguf")
    file = file or os.path.basename(urllib.parse.urlparse(link).path)
    dest = os.path.join(LOCAL_DIR, file)
    if not os.path.exists(dest):
        print(f"Downloading {file} on Google's side. This uses none of your mobile data and takes about a minute...")
        part = dest + ".part"
        if subprocess.run(["curl", "-sSL", "--fail", "-o", part, link]).returncode != 0:
            fail("The download failed. Check the link, then run this cell again.")
        os.replace(part, dest)
    return dest

def get_model():
    if MODEL.startswith("Other"):
        return download(OTHER_MODEL_LINK, None)
    spec = MODELS[MODEL]
    if spec["drive"]:
        path = from_drive(spec["file"])
        if path:
            return path
        print("Downloading it instead.")
    return download(spec["hf"], spec["file"])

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
        display(HTML(f'<p style="font-size:20px;margin:16px 0"><a href="{link}" target="_blank">Open in Offline Writer</a></p><p>When you finish: Runtime, then Disconnect and delete runtime.</p>'))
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

export const NOTEBOOKS = [
  {
    id: 'Gemma 3 4B',
    file: 'Offline_Writer_Gemma.ipynb',
    note: 'It loads from your Google Drive, so allow Drive if asked. If it is not there it downloads instead.',
  },
  {
    id: 'Lumimaid 8B',
    file: 'Offline_Writer_Lumimaid.ipynb',
    note: "It downloads on Google's side and uses none of your mobile data.",
  },
  {
    id: 'Stheno 8B',
    file: 'Offline_Writer_Stheno.ipynb',
    note: "It downloads on Google's side and uses none of your mobile data.",
  },
  {
    id: 'Dolphin 8B',
    file: 'Offline_Writer_Dolphin.ipynb',
    note: "It downloads on Google's side and uses none of your mobile data.",
  },
  {
    id: 'Other (paste a Hugging Face link below)',
    file: 'Offline_Writer_Other.ipynb',
    note: 'Paste a link to a .gguf file on huggingface.co into cell 1 first.',
  },
];

const lines = (text) => text.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l));

export function makeNotebook(entry) {
  const label = entry.id.startsWith('Other') ? 'Your own model' : entry.id;
  return {
    nbformat: 4,
    nbformat_minor: 0,
    metadata: {
      accelerator: 'GPU',
      colab: { gpuType: 'T4', provenance: [], name: entry.file },
      kernelspec: { display_name: 'Python 3', name: 'python3' },
      language_info: { name: 'python' },
    },
    cells: [
      { cell_type: 'markdown', metadata: {}, source: lines(intro(label, entry.note)) },
      {
        cell_type: 'code',
        metadata: { cellView: 'form' },
        execution_count: null,
        outputs: [],
        source: lines(cell1.replace('MODEL = "Lumimaid 8B"', `MODEL = "${entry.id}"`)),
      },
      {
        cell_type: 'code',
        metadata: { cellView: 'form' },
        execution_count: null,
        outputs: [],
        source: lines(cell2),
      },
    ],
  };
}

if (process.argv[1].endsWith('make-notebook.mjs')) {
  mkdirSync('notebook', { recursive: true });
  for (const entry of NOTEBOOKS) {
    writeFileSync(`notebook/${entry.file}`, JSON.stringify(makeNotebook(entry), null, 1) + '\n');
  }
  console.log(`Wrote ${NOTEBOOKS.length} notebooks to notebook/`);
}
