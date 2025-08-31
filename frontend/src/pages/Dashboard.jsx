import { useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../api/client";

export default function Dashboard() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [twitterUrl, setTwitterUrl] = useState("");
  const [msg, setMsg] = useState("");
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  function handleFileChange(e) {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setUploadedUrl("");
      setTwitterUrl("");
      setMsg("");
    }
  }

  async function handleUpload() {
    if (!file) return alert("Please select a file first");

    const formData = new FormData();
    formData.append("media", file);

    try {
      setMsg("Uploading..."); // optional status
      const token = localStorage.getItem("token");
      const res = await client.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });

      setUploadedUrl(res.data.url);
      setTwitterUrl(res.data.twitterUrl);
      setMsg(res.data.message || "✅ Upload successful!");
    } catch (err) {
      console.error("Upload error:", err);

      // Show full backend error
      const detailedMsg =
        err.response?.data?.error || 
        err.response?.data?.message || 
        JSON.stringify(err.response?.data) || 
        err.message;

      setMsg(`❌ Upload/Tweet failed: ${detailedMsg}`);
    }
  }

  return (
    <div style={{ padding: "20px" }}>
      <h2>Dashboard</h2>
      <button onClick={handleLogout}>Logout</button>

      <hr />

      <input type="file" onChange={handleFileChange} />
      <button onClick={handleUpload}>Upload & Tweet</button>

      {msg && <p>{msg}</p>}

      {preview && (
        <div>
          <h4>Preview:</h4>
          <img
            src={preview}
            alt="Preview"
            style={{ width: "200px", marginTop: "10px" }}
          />
        </div>
      )}

      {uploadedUrl && (
        <div style={{ marginTop: "20px" }}>
          <p>
            Local URL: <a href={uploadedUrl} target="_blank">{uploadedUrl}</a>
          </p>
          {twitterUrl && (
            <p>
              Twitter URL: <a href={twitterUrl} target="_blank">{twitterUrl}</a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
