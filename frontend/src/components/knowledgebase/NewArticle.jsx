import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import {
  createArticle,
  getArticle,
  updateArticle,
  getOptions,
} from "../../api/knowledgebase";
import { getUsers } from "../../api/users";
import "../../styles/KnowledgeBase.css";

const today = new Date().toISOString().split("T")[0];

const NewArticle = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState([]);
  const [options, setOptions] = useState({
    statuses: ["Draft", "In Review", "Published", "Archived"],
    languages: ["Any", "English", "Hindi", "Gujarati", "Spanish"],
    categories: [],
    portals: [],
    teams: [],
  });

  const [form, setForm] = useState({
    name: "",
    status: "Draft",
    language: "Any",
    categoryId: "",
    portalId: "",
    teamId: "",
    assignedUserId: "",
    publishedDate: today,
    expirationDate: "",
    content: "",
  });

  const modules = useMemo(
    () => ({
      toolbar: [
        [{ font: [] }],
        ["bold", "italic", "underline"],
        [{ list: "ordered" }, { list: "bullet" }],
        [{ align: [] }],
        ["link", "image"],
        ["clean"],
      ],
    }),
    []
  );

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [optData, userData] = await Promise.all([
          getOptions(),
          getUsers().catch(() => []),
        ]);

        setOptions((prev) => ({
          ...prev,
          statuses: optData?.statuses || prev.statuses,
          languages: optData?.languages || prev.languages,
          categories: optData?.categories || [],
          portals: optData?.portals || [],
          teams: optData?.teams || [],
        }));

        const rawUsers = userData?.data || userData || [];
        setUsers(Array.isArray(rawUsers) ? rawUsers : []);
      } catch (error) {
        console.error("Failed to load options or users:", error);
      }
    };

    loadInitialData();
  }, []);

  useEffect(() => {
    const loadArticle = async () => {
      if (!isEditMode) {
        setLoading(false);
        return;
      }

      try {
        const data = await getArticle(id);

        setForm({
          name: data?.name || "",
          status: data?.status || "Draft",
          language: data?.language || "Any",
          categoryId: data?.categories?.[0]?.id ? String(data.categories[0].id) : "",
          portalId: data?.portals?.[0]?.id ? String(data.portals[0].id) : "",
          teamId: data?.teams?.[0]?.id ? String(data.teams[0].id) : "",
          assignedUserId: data?.assigned_user_id
            ? String(data.assigned_user_id)
            : "",
          publishedDate: data?.publish_date || today,
          expirationDate: data?.expiration_date || "",
          content: data?.content || "",
        });
      } catch (error) {
        console.error("Failed to load article:", error);
      } finally {
        setLoading(false);
      }
    };

    loadArticle();
  }, [id, isEditMode]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Name is required");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        status: form.status,
        language: form.language,
        account: "",
        publish_date: form.publishedDate || null,
        expiration_date: form.expirationDate || null,
        content: form.content,
        assigned_user_id: form.assignedUserId ? String(form.assignedUserId) : null,
        category_ids: form.categoryId ? [Number(form.categoryId)] : [],
        portal_ids: form.portalId ? [Number(form.portalId)] : [],
        team_ids: form.teamId ? [Number(form.teamId)] : [],
      };

      if (isEditMode) {
        await updateArticle(id, payload);
      } else {
        await createArticle(payload);
      }

      navigate("/knowledge-base");
    } catch (error) {
      console.error("ERROR:", error.response?.data || error.message);
      alert(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="na-page">
        <div className="kb-loading">
          <div className="kb-spinner"></div>
          <p>Loading article...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="na-page">
      <div className="na-wrapper">
        <div className="na-header">
          <div>
            <div className="na-breadcrumb">
              <span
                className="na-breadcrumb-link"
                onClick={() => navigate("/knowledge-base")}
              >
                Knowledge Base
              </span>
              {" "}&gt; {isEditMode ? "Edit article" : "New article"}
            </div>
            <h2 className="na-heading">
              {isEditMode ? "Edit Article" : "Create New Article"}
            </h2>
          </div>

          <button className="na-back" onClick={() => navigate(-1)} type="button">
            Back
          </button>
        </div>

        <form className="na-form" onSubmit={handleSave}>
          <div className="na-card">
            <div className="na-card-title">Basic Details</div>

            <input
              className="na-input full"
              placeholder="Name"
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />

            <div className="na-grid">
              <select
                className="na-input"
                value={form.status}
                onChange={(e) => handleChange("status", e.target.value)}
              >
                {options.statuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>

              <select
                className="na-input"
                value={form.language}
                onChange={(e) => handleChange("language", e.target.value)}
              >
                {options.languages.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                className="na-input"
                value={form.categoryId}
                onChange={(e) => handleChange("categoryId", e.target.value)}
              >
                <option value="">Select Category</option>
                {options.categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                className="na-input"
                value={form.publishedDate}
                onChange={(e) => handleChange("publishedDate", e.target.value)}
              />

              <select
                className="na-input"
                value={form.portalId}
                onChange={(e) => handleChange("portalId", e.target.value)}
              >
                <option value="">Select Portal</option>
                {options.portals.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                className="na-input"
                value={form.expirationDate}
                onChange={(e) => handleChange("expirationDate", e.target.value)}
              />

              <select
                className="na-input"
                value={form.teamId}
                onChange={(e) => handleChange("teamId", e.target.value)}
              >
                <option value="">Select Team</option>
                {options.teams.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>

              <select
                className="na-input"
                value={form.assignedUserId}
                onChange={(e) => handleChange("assignedUserId", e.target.value)}
              >
                <option value="">Select Assigned User</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullname || u.username || u.name || `User #${u.id}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="na-card">
            <div className="na-card-title">Article Content</div>

            <ReactQuill
              theme="snow"
              value={form.content}
              onChange={(value) => handleChange("content", value)}
              modules={modules}
              className="na-editor"
            />

            <div className="na-content-footer">
              <span>
                {form.content?.replace(/<[^>]*>/g, "").length || 0} characters
              </span>
            </div>
          </div>

          <div className="na-footer">
            <button className="na-save" type="submit" disabled={saving}>
              {saving ? "Saving..." : isEditMode ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewArticle;