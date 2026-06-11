import { useState, useEffect } from "react";
import axios from "axios";

const Emails = () => {
  const [form, setForm] = useState({ receiver: "", subject: "", body: "" });
  const [activeTab, setActiveTab] = useState("inbox");
  const [emailList, setEmailList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab !== "compose") {
      fetchEmails(activeTab);
    }
  }, [activeTab]);

  const fetchEmails = async (folder) => {
    setLoading(true);
    setEmailList([]); // Clear current list immediately to prevent mixing data
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:5000/api/emails/list/${folder}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Ensure we only set the state if the user hasn't switched tabs while loading
      setEmailList(res.data);
    } catch (e) {
      console.error("Failed to fetch emails", e);
      setEmailList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/api/emails/send", form, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert("Email sent successfully!");
      setForm({ receiver: "", subject: "", body: "" });
      setActiveTab("sent"); // Switches tab, which triggers useEffect
    } catch (e) {
      alert("Failed to send email");
    }
  };

  const navBtn = { width: '100%', padding: '10px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '20px', cursor: 'pointer', marginBottom: '20px' };
  const navItem = { padding: '10px', cursor: 'pointer', borderRadius: '4px', marginBottom: '5px' };
  const inputStyle = { padding: '10px', borderRadius: '4px', border: '1px solid #ccc' };
  const btnStyle = { padding: '10px', background: '#c0392b', color: 'white', border: 'none', cursor: 'pointer', borderRadius: '4px' };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 60px)", background: "#f9f9f9" }}>
      <div style={{ width: "200px", padding: "20px", borderRight: "1px solid #ddd" }}>
        <button onClick={() => setActiveTab("compose")} style={navBtn}>+ Compose</button>
        <div onClick={() => setActiveTab("inbox")} style={navItem}>Inbox</div>
        <div onClick={() => setActiveTab("sent")} style={navItem}>Sent</div>
      </div>
      <div style={{ flex: 1, padding: "20px" }}>
        {activeTab === "compose" ? (
          <div style={{ maxWidth: "600px", display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h2>Compose Email</h2>
            <input placeholder="To" onChange={(e) => setForm({...form, receiver: e.target.value})} value={form.receiver} style={inputStyle} />
            <input placeholder="Subject" onChange={(e) => setForm({...form, subject: e.target.value})} value={form.subject} style={inputStyle} />
            <textarea placeholder="Body" rows="15" onChange={(e) => setForm({...form, body: e.target.value})} value={form.body} style={inputStyle} />
            <button onClick={handleSend} style={btnStyle}>Send Email</button>
          </div>
        ) : (
          <div>
            <h2>{activeTab.toUpperCase()}</h2>
            {loading ? (
              <p>Loading...</p>
            ) : emailList.length === 0 ? (
              <p>No messages in {activeTab}.</p>
            ) : (
              emailList.map(email => (
                <div key={email.id} style={{ padding: '15px', borderBottom: '1px solid #eee', background: 'white', marginBottom: '5px' }}>
                  <strong>To: {email.receiver}</strong> | {email.subject}
                  <p style={{ fontSize: '12px', color: '#666' }}>{new Date(email.created_at).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Emails;