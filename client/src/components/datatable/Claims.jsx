// ClaimsList.jsx
import "./datatable.scss";
import { DataGrid } from "@mui/x-data-grid";
import { makeStyles } from "@material-ui/core/styles";
import SearchIcon from "@material-ui/icons/Search";
import InputAdornment from "@material-ui/core/InputAdornment";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { BASE_URL } from "../../config/baseUrl";
import {
  Button,
  TextField,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@material-ui/core";
import { useAuthUser } from "react-auth-kit";

const useStyles = makeStyles(() => ({
  header: { height: "70px" },
  searchBox: {
    "& .MuiOutlinedInput-root": {
      border: "solid 1px gray",
      borderRadius: 5,
      height: 55,
      width: 600,
    },
  },
  button: { textTransform: "capitalize" },
}));

// --- helpers ---
const GREEN = "#2e7d32";
const RED = "#d32f2f";
const BLACK = "#000000";

const fmtDateTime = (iso) => {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
};
const fullName = (u) =>
  u && (u.firstName || u.lastName)
    ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim()
    : u && u.id
    ? `#${u.id}`
    : "-";
const safe = (v) =>
  v === null || v === undefined || v === "" ? "-" : String(v);
const decodeJwtUserId = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload?.id ?? null;
  } catch {
    return null;
  }
};
const getFilenameFromDisposition = (disp) => {
  if (!disp) return null;
  const m = /filename\*?=(?:UTF-8''|")?([^;\r\n"]+)/i.exec(disp);
  return m ? decodeURIComponent(m[1].replace(/"/g, "")) : null;
};

const ClaimsList = () => {
  const auth = useAuthUser();
  const classes = useStyles();

  const token = auth()?.jwtToken || "";
  const loggedInUserId = decodeJwtUserId(token);
  const accessLevel =
    auth()?.access_level ||
    auth()?.user?.access_level ||
    localStorage.getItem("access_level") ||
    "";
  const isRIB = String(accessLevel).toLowerCase() === "rib";

  const [claims, setClaims] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // modals/state
  const [editOpen, setEditOpen] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [working, setWorking] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackWorking, setFeedbackWorking] = useState(false);

  // fetch claims
  const loadClaims = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${BASE_URL}/claim`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClaims(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch claims.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaims();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // actions
  const openEditCase = (row) => {
    setSelectedClaim(row);
    setEditOpen(true);
  };
  const closeEditCase = () => {
    setEditOpen(false);
    setSelectedClaim(null);
  };

  const openFeedback = (row) => {
    setSelectedClaim(row);
    setFeedbackText(row?.rib_feedback || "");
    setFeedbackOpen(true);
  };
  const closeFeedback = () => {
    setFeedbackOpen(false);
    setSelectedClaim(null);
    setFeedbackText("");
  };

  const allowTrack = async () => {
    if (!selectedClaim) return;
    try {
      setWorking(true);
      await axios.put(
        `${BASE_URL}/claim/transfer`,
        { id: selectedClaim.id, userId: loggedInUserId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Case set to trackable.");
      await loadClaims();
      closeEditCase();
    } catch (e) {
      const msg =
        e?.response?.data?.message || e.message || "Failed to allow tracking.";
      toast.error(msg);
    } finally {
      setWorking(false);
    }
  };

  const closeCase = async () => {
    if (!selectedClaim) return;
    try {
      setWorking(true);
      await axios.put(
        `${BASE_URL}/claim/close`,
        { id: selectedClaim.id, userId: loggedInUserId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Case closed.");
      await loadClaims();
      closeEditCase();
    } catch (e) {
      const msg =
        e?.response?.data?.message || e.message || "Failed to close case.";
      toast.error(msg);
    } finally {
      setWorking(false);
    }
  };

  const deleteCase = async (row) => {
    if (!window.confirm(`Delete claim #${row.id}?`)) return;
    try {
      await axios.delete(`${BASE_URL}/claim/${row.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Case deleted.");
      await loadClaims();
    } catch (e) {
      const msg =
        e?.response?.data?.message || e.message || "Failed to delete case.";
      toast.error(msg);
    }
  };

  // ✅ EXPORT CLAIMS (XLSX download)
  const handleExportClaims = async () => {
    try {
      setDownloading(true);

      let res;
      try {
        res = await axios.get(`${BASE_URL}/report/claims.xlsx`, {
          responseType: "blob",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        res = await axios.get(`${BASE_URL}/claim/exportClaims`, {
          responseType: "blob",
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      const disposition = res.headers["content-disposition"];
      const filename =
        getFilenameFromDisposition(disposition) ||
        `claims_report_${new Date().toISOString().slice(0, 10)}.xlsx`;

      const blob = new Blob([res.data], {
        type:
          res.headers["content-type"] ||
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to download claims report.");
    } finally {
      setDownloading(false);
    }
  };

  // ✅ DEFINE submitFeedback (this was missing -> caused "no-undef")
  const submitFeedback = async () => {
    if (!selectedClaim) return;
    try {
      setFeedbackWorking(true);
      await axios.put(
        `${BASE_URL}/claim/feedback`,
        {
          claimId: selectedClaim.id,
          userId: loggedInUserId,
          feedback: feedbackText,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Feedback submitted.");
      await loadClaims();
      closeFeedback();
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        e.message ||
        "Failed to submit feedback.";
      toast.error(msg);
    } finally {
      setFeedbackWorking(false);
    }
  };

  // search filtering
  const filteredRows =
    search.trim() === ""
      ? claims
      : claims.filter((c) => {
          const values = [
            c.id,
            c.caseStatus,
            c.rnp_feedback,
            c.rib_feedback,
            c?.vehicle?.plateNumber,
            c?.vehicle?.model,
            c?.created_by?.firstName,
            c?.created_by?.lastName,
            c?.transfered_by?.firstName,
            c?.transfered_by?.lastName,
            c?.tracked_by?.firstName,
            c?.tracked_by?.lastName,
            c.created_at,
          ]
            .filter(Boolean)
            .map(String)
            .map((s) => s.toLowerCase());
          return values.some((v) => v.includes(search.toLowerCase()));
        });

  // columns
  const columns = [
    { field: "id", headerName: "ID", width: 80, valueGetter: (p) => p.row.id },
    {
      field: "reporter",
      headerName: "Reporter",
      width: 180,
      renderCell: (p) => <span>{fullName(p.row.created_by)}</span>,
      sortable: false,
    },
    {
      field: "caseStatus",
      headerName: "Case Status",
      width: 260,
      renderCell: (p) => {
        const value = safe(p.row.caseStatus);
        const v = String(value).toLowerCase();
        const statusColor = v === "track" ? GREEN : v === "close" ? RED : BLACK;
        return (
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              paddingLeft: 20,
            }}
          >
            <span style={{ color: statusColor, fontWeight: 600 }}>{value}</span>
            {isRIB && (
              <Button
                size="small"
                variant="outlined"
                style={{ textTransform: "none", borderColor: GREEN, color: GREEN }}
                onClick={() => openEditCase(p.row)}
              >
                Edit Case
              </Button>
            )}
          </div>
        );
      },
    },
    {
      field: "created_at",
      headerName: "Reported At",
      width: 200,
      valueGetter: (p) => fmtDateTime(p.row.created_at),
    },
    {
      field: "rnp_feedback",
      headerName: "RNP Feedback",
      width: 220,
      valueGetter: (p) => safe(p.row.rnp_feedback),
    },
    {
      field: "rib_feedback",
      headerName: "RIB Feedback",
      width: 220,
      valueGetter: (p) => safe(p.row.rib_feedback),
    },
    {
      field: "transfered_by",
      headerName: "Transferred By",
      width: 180,
      renderCell: (p) => <span>{fullName(p.row.transfered_by)}</span>,
      sortable: false,
    },
    {
      field: "tracked_by",
      headerName: "Tracked By",
      width: 180,
      renderCell: (p) => <span>{fullName(p.row.tracked_by)}</span>,
      sortable: false,
    },
    {
      field: "plateNumber",
      headerName: "Plate Number",
      width: 140,
      valueGetter: (p) => safe(p.row?.vehicle?.plateNumber),
    },
    {
      field: "model",
      headerName: "Model",
      width: 140,
      valueGetter: (p) => safe(p.row?.vehicle?.model),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 280,
      renderCell: (p) => (
        <div style={{ display: "flex", gap: 8 }}>
          {isRIB && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => openFeedback(p.row)}
              style={{ textTransform: "none", borderColor: GREEN, color: GREEN }}
            >
              Feedback
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            color="secondary"
            onClick={() => deleteCase(p.row)}
            style={{ textTransform: "none" }}
          >
            Delete
          </Button>
        </div>
      ),
      sortable: false,
    },
  ];

  return (
    <>
      <div className="datatable">
        <ToastContainer />
        <div style={{ marginBottom: 24 }} className="upper-section-trip">
          <h3 style={{ marginBottom: 12, paddingRight: 50 }}>Claims</h3>

          <div className={classes.searchBox}>
            <TextField
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              name="search"
              placeholder="Search by status, reporter, plate, model, feedback…"
              variant="outlined"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </div>

          <div>
            <button
              onClick={handleExportClaims}
              style={{
                padding: "13px",
                width: "150px",
                borderRadius: "7px",
                marginLeft: "30px",
                backgroundColor: "#09143c",
                color: "white",
                border: "solid 1px #09143c",
                cursor: downloading ? "not-allowed" : "pointer",
                opacity: downloading ? 0.6 : 1,
              }}
              disabled={downloading}
            >
              {downloading ? "Downloading..." : "Download Report"}
            </button>
          </div>
        </div>

        <DataGrid
          className="datagrid"
          rows={filteredRows}
          columns={columns}
          getRowId={(row) => row.id}
          loading={loading}
          pageSize={9}
          rowsPerPageOptions={[9, 25, 50]}
          checkboxSelection={false}
          disableSelectionOnClick
        />
      </div>

      {/* Edit Case Modal */}
      <Dialog open={editOpen} onClose={closeEditCase} maxWidth="xs" fullWidth>
        <DialogTitle>Edit Case</DialogTitle>
        <DialogContent>
          <div style={{ marginBottom: 8 }}>
            Claim #{selectedClaim?.id} — Current status:{" "}
            <strong>{safe(selectedClaim?.caseStatus)}</strong>
          </div>
          <div>Choose an action:</div>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEditCase} disabled={working}>
            Cancel
          </Button>
          <Button
            variant="outlined"
            onClick={allowTrack}
            disabled={working || !isRIB}
            style={{ borderColor: GREEN, color: GREEN, textTransform: "none" }}
          >
            {working ? "Working…" : "Allow Track"}
          </Button>
          <Button
            onClick={closeCase}
            disabled={working || !isRIB}
            variant="contained"
            style={{ backgroundColor: RED, color: "#fff", textTransform: "none" }}
          >
            {working ? "Working…" : "Close Case"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Feedback Modal (RIB only) */}
      <Dialog open={feedbackOpen} onClose={closeFeedback} maxWidth="sm" fullWidth>
        <DialogTitle>RIB Feedback</DialogTitle>
        <DialogContent>
          <textarea
            rows={6}
            style={{ width: "100%", resize: "vertical", padding: 8 }}
            placeholder="Write feedback…"
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            disabled={feedbackWorking}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeFeedback} disabled={feedbackWorking}>
            Cancel
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={submitFeedback}
            disabled={feedbackWorking || !isRIB || !feedbackText.trim()}
            style={{ textTransform: "none" }}
          >
            {feedbackWorking ? "Submitting…" : "Submit"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ClaimsList;
