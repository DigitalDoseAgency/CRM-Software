import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDesignation } from "../api/designations";

const DesignationDetails = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    getDesignation(id).then(setData).catch(console.error);
  }, [id]);

  if (!data) return <div>Loading...</div>;

  return (
    <div className="dh-page">
      <h1>{data.name}</h1>
      <div className="dh-panel">
        <p><strong>Parent Designation:</strong> {data.parent_designation}</p>
        <p><strong>Status:</strong> {data.status}</p>
        <p><strong>Created At:</strong> {data.created_at}</p>
      </div>
    </div>
  );
};
export default DesignationDetails;