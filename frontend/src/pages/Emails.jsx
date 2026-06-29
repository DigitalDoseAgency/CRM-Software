import { useState, useEffect } from "react";
import axios from "axios";

const Emails = () => {
  const [activeTab, setActiveTab] = useState("inbox");
  const [emailList, setEmailList] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [form, setForm] = useState({ receiver: "", cc: "", bcc: "", subject: "", body: "", files: null });
  const [starred, setStarred] = useState(() => {
    const saved = localStorage.getItem("starredEmails");
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  const toggleStar = (id) => {
    setStarred(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem("starredEmails", JSON.stringify(Array.from(next)));
      return next;
    });
  };

  const handleAction = async (action, folder = "") => {
    if (selectedIds.size === 0) return;
    try {
        if (action === "move") {
            await axios.post("http://127.0.0.1:5000/api/emails/move", { ids: Array.from(selectedIds), folder }, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
        } else {
            await axios.post("http://127.0.0.1:5000/api/emails/bulk-action", { ids: Array.from(selectedIds), action }, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
        }
        window.location.reload();
    } catch (e) { alert("Action failed."); }
  };

  const handleSend = async () => {
    try {
        await axios.post("http://127.0.0.1:5000/api/emails/send", form, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
        alert("Email Sent!");
        setForm({ receiver: "", cc: "", bcc: "", subject: "", body: "", files: null });
        setActiveTab("sent");
    } catch (e) { console.error(e); alert("Failed to send."); }
  };

  const handleSaveDraft = async () => {
    try {
        await axios.post("http://127.0.0.1:5000/api/emails/save-draft", form, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
        alert("Draft saved!");
        setForm({ receiver: "", cc: "", bcc: "", subject: "", body: "", files: null });
        setActiveTab("drafts");
    } catch (e) { console.error(e); alert("Failed to save draft."); }
  };

  useEffect(() => {
    if (activeTab === "compose") return;
    const fetchEmails = async () => {
      try {
        if (activeTab === 'important') {
            const [inboxRes, sentRes] = await Promise.all([
                axios.get(`http://127.0.0.1:5000/api/emails/list/inbox`, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } }),
                axios.get(`http://127.0.0.1:5000/api/emails/list/sent`, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } })
            ]);
            setEmailList([...inboxRes.data, ...sentRes.data].filter(e => starred.has(e.id)));
        } else {
            const res = await axios.get(`http://127.0.0.1:5000/api/emails/list/${activeTab}`, { headers: { Authorization: "Bearer " + localStorage.getItem("token") } });
            setEmailList(res.data);
        }
      } catch (e) { setEmailList([]); }
    };
    fetchEmails();
  }, [activeTab, starred]); 

  const inputStyle = { width: "100%", padding: "10px", marginBottom: "10px", borderRadius: "4px", border: "1px solid #ddd" };
  const btnStyle = { padding: "8px 16px", borderRadius: "6px", border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: "0.9em", fontWeight: "600" };

  return (
    <div style={{ display: "flex", minHeight: "80vh", background: "#fff", borderRadius: "8px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", overflow: "hidden", margin: "20px" }}>
      <div style={{ width: "240px", display: "flex", flexDirection: "column", gap: "2px", paddingTop: "20px", borderRight: "1px solid #eee", background: "#fafafa" }}>
        {["inbox", "sent", "spam", "bin", "important", "drafts"].map(tab => (
            <button key={tab} onClick={() => { setActiveTab(tab); setSelectedIds(new Set()); }} style={{ padding: "10px 15px", cursor: "pointer", background: activeTab === tab ? "#fce4e4" : "transparent", color: activeTab === tab ? "#b71c1c" : "#555", border: "none", textAlign: "left", textTransform: "capitalize", fontWeight: activeTab === tab ? "bold" : "normal" }}>
                {tab === 'important' ? 'Marked as Important' : tab}
            </button>
        ))}
      </div>

      <div style={{ flex: 1, padding: "30px" }}>
        {activeTab === "compose" ? (
            <div style={{ maxWidth: "800px" }}>
                <h2 style={{ marginBottom: "20px" }}>New Message</h2>
                <input placeholder="To" style={inputStyle} value={form.receiver} onChange={e => setForm({...form, receiver: e.target.value})} />
                <div style={{ display: "flex", gap: "10px" }}>
                    <input placeholder="CC" style={inputStyle} value={form.cc} onChange={e => setForm({...form, cc: e.target.value})} />
                    <input placeholder="BCC" style={inputStyle} value={form.bcc} onChange={e => setForm({...form, bcc: e.target.value})} />
                </div>
                <input placeholder="Subject" style={inputStyle} value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} />
                <textarea placeholder="Body" style={{...inputStyle, height: "200px"}} value={form.body} onChange={e => setForm({...form, body: e.target.value})} />
                <div style={{ marginBottom: "15px" }}>
                    <label style={{ fontSize: "0.9em", color: "#666" }}>📎 Attach Files: </label>
                    <input type="file" onChange={e => setForm({...form, files: e.target.files})} />
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={handleSend} style={{ background: "#b71c1c", color: "#fff", border: "none", padding: "10px 20px", borderRadius: "6px", fontWeight: "bold" }}>Send Email</button>
                    <button onClick={handleSaveDraft} style={btnStyle}>Save Draft</button>
                </div>
            </div>
        ) : (
            <>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px", borderBottom: "1px solid #eee", paddingBottom: "15px", alignItems: "center" }}>
                    <h2 style={{ textTransform: "capitalize", margin: 0 }}>{activeTab === 'important' ? 'Marked as Important' : activeTab}</h2>
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button style={btnStyle} onClick={() => selectedIds.size === emailList.length && emailList.length > 0 ? setSelectedIds(new Set()) : setSelectedIds(new Set(emailList.map(e => e.id)))}>Select/Unselect All</button>
                        {activeTab === "bin" ? (
                            <>
                                <button style={btnStyle} onClick={() => handleAction("restore")}>Restore</button>
                                <button style={{...btnStyle, color: "#b71c1c", borderColor: "#b71c1c"}} onClick={() => handleAction("clear")}>Clear Bin</button>
                            </>
                        ) : (
                            <>
                                <button style={btnStyle} onClick={() => handleAction("move", activeTab === "spam" ? "inbox" : "spam")}>{activeTab === "spam" ? "Unmark as Spam" : "Mark as Spam"}</button>
                                <button style={{...btnStyle, color: "#b71c1c", borderColor: "#b71c1c"}} onClick={() => handleAction("move", "bin")}>Delete</button>
                            </>
                        )}
                        <button onClick={() => setActiveTab("compose")} style={{ background: "#b71c1c", color: "#fff", border: "none", padding: "8px 20px", borderRadius: "6px", fontWeight: "bold", fontSize: "0.9em" }}>+ Compose</button>
                    </div>
                </div>
                {emailList.map(e => (
                    <div key={e.id} style={{ display: "grid", gridTemplateColumns: "30px 30px 200px 1fr auto", padding: "12px 10px", borderBottom: "1px solid #f2f4f7", alignItems: "center" }}>
                        <input type="checkbox" checked={selectedIds.has(e.id)} onChange={() => {
                            const next = new Set(selectedIds);
                            next.has(e.id) ? next.delete(e.id) : next.add(e.id);
                            setSelectedIds(next);
                        }} />
                        <span onClick={() => toggleStar(e.id)} style={{ cursor: "pointer", fontSize: "1.3em", color: starred.has(e.id) ? "#fbbc04" : "#dadce0" }}>{starred.has(e.id) ? "★" : "☆"}</span>
                        <span style={{ fontWeight: "600" }}>{e.receiver || "Draft"}</span>
                        <span>{e.subject}</span>
                        <span style={{ fontSize: "0.85em", color: "#666" }}>
                            {e.date_received ? new Date(e.date_received).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ""}
                        </span>
                    </div>
                ))}
            </>
        )}
      </div>
    </div>
  );
};

export default Emails;