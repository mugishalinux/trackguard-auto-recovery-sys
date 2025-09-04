// UsersList.jsx
import "./datatable.scss";
import { DataGrid } from "@mui/x-data-grid";
import { makeStyles } from "@material-ui/core/styles";
import {
  skippersColumn,
} from "../../datatablesource";
import SearchIcon from "@material-ui/icons/Search";
import InputAdornment from "@material-ui/core/InputAdornment";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { ToastContainer, toast } from "react-toastify";
import { Link } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { BASE_URL } from "../../config/baseUrl";
import {
  Grid,
  Button,
  TextField,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@material-ui/core";
import { useAuthUser } from "react-auth-kit";
import ArrowBackIcon from "@material-ui/icons/ArrowBack";
import ArrowForwardIcon from "@material-ui/icons/ArrowForward";

const useStyles = makeStyles((theme) => ({
  header: { height: "70px" },
  searchBox: {
    "& .MuiOutlinedInput-root": {
      border: "solid 1px gray",
      borderRadius: 5,
      height: 55,
      width: 600,
    },
  },
  menuItem: {
    borderBottom: `1px solid white`,
    backgroundColor: "white",
    "&:last-child": { borderBottom: `1px solid white`, backgroundColor: "white" },
    "&:first-child": { borderBottom: `1px solid white`, backgroundColor: "white" },
  },
  selectBox: { width: "200px" },
  middle: { height: "350px", backgroundColor: "#007ACC" },
  formControl: { backgroundColor: "#fff", marginTop: 50, borderRadius: 5, textTransform: "capitalize" },
  container: { marginTop: 80 },
  title: { marginTop: 50, color: "#fff" },
  footer: { height: "50px", backgroundColor: "#535A6B" },
  root: { width: "100%", maxWidth: 360, backgroundColor: theme.palette.background.paper },
  button: { textTransform: "capitalize" },
}));

const UsersList = () => {
  const auth = useAuthUser();
  const classes = useStyles();

  const [user, setUser] = useState([]);
  const [tempUsers, setTempUsers] = useState([]);
  const [rowValue, setRowValue] = useState({});
  const [requestLoad, setRequestLoad] = useState(false);
  const [requestDialog, setRequestDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [filteredUsers, setFilteredUsers] = useState(user);
  const [downloading, setDownloading] = useState(false);

  const sliderRef = useRef(null);
  const [currentImage, setCurrentImage] = useState(0);

  const previousImage = () => sliderRef.current?.slickPrev();
  const nextImage = () => sliderRef.current?.slickNext();

  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    beforeChange: (_, next) => setCurrentImage(next),
  };

  // NEW state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);

  // NEW handlers
  const handleOpenUpload = () => setUploadOpen(true);
  const handleCloseUpload = () => {
    setUploadOpen(false);
    setUploadFile(null);
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    setUploadFile(f || null);
  };

  const handleUploadSubmit = async () => {
    if (!uploadFile) {
      toast.warning("Please choose an Excel/CSV file first.");
      return;
    }

    try {
      setUploading(true);

      const fd = new FormData();
      // The backend expects field name "file"
      fd.append("file", uploadFile);

      const res = await axios.post(`${BASE_URL}/user/upload`, fd, {
        headers: {
          Authorization: `Bearer ${auth()?.jwtToken}`,
          // DO NOT set Content-Type manually; let the browser set the multipart boundary
        },
      });

      toast.success(res?.data?.message || "Users uploaded successfully.");
      // refresh list
      const list = await axios.get(`${BASE_URL}/user`, {
        headers: { Authorization: `Bearer ${auth()?.jwtToken}` },
      });
      setUser(list.data);
      setTempUsers(list.data);

      handleCloseUpload();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Upload failed. Please try again.";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };


  const handleRoleSelect = (event) => {
    const role = event.target.value;
    setSelectedRole(role);
    if (role === "") {
      setUser(tempUsers);
    } else {
      const filteredResult = tempUsers.filter((u) => u.access_level === role);
      setUser(filteredResult);
    }
  };

  const getFilenameFromDisposition = (disposition) => {
    if (!disposition) return null;
    const match = /filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i.exec(disposition);
    return match ? decodeURIComponent(match[1]) : null;
  };

  const handleExportUsersReport = async () => {
    try {
      setDownloading(true);

      const res = await axios.get(`${BASE_URL}/user/exportUsers`, {
        responseType: "blob",
        headers: {
          Authorization: `Bearer ${auth()?.jwtToken}`,
        },
        // withCredentials: true, // if using cookie auth across domains
      });

      const disposition = res.headers["content-disposition"];
      const filename =
        getFilenameFromDisposition(disposition) ||
        `users_report${new Date().toISOString().slice(0, 10)}.xlsx`;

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
      toast.error("Failed to download report.");
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    axios
      .get(`${BASE_URL}/user`, {
        headers: { Authorization: `Bearer ${auth()?.jwtToken}` },
      })
      .then((response) => {
        setUser(response.data);
        setTempUsers(response.data);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Failed to fetch users.");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenDialog = () => setOpen(true);
  const handleCloseDialog = () => setOpen(false);

  const handleDelete = (id) => {
    // Example local delete (your backend delete already exists below in actionColumns)
    // setUser((prev) => prev.filter((item) => item.id !== id));
  };

  const actionColumns = [
    {
      field: "action",
      headerName: "Action",
      width: 330,
      renderCell: (params) => {
        let statusText = params.row.status == 2 ? "Activate Account" : "Disable Account";
        return (
          <div className="cellAction">
            <div
              className="updateButton"
              onClick={() => {
                let url = "";
                if (params.row.status == 2) {
                  url = `${BASE_URL}/user/active/${params.row.id}`;
                } else if (params.row.status == 1) {
                  url = `${BASE_URL}/user/disactive/${params.row.id}`;
                }

                fetch(url, {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${auth()?.jwtToken}`,
                  },
                  body: JSON.stringify({ id: params.row.id }),
                })
                  .then((response) => {
                    if (!response.ok) throw new Error("Request failed");
                    toast.success("Account was successfully updated", {
                      position: "top-right",
                      autoClose: 2000,
                      theme: "light",
                    });
                  })
                  .then(() => {
                    axios
                      .get(`${BASE_URL}/user`, {
                        headers: { Authorization: `Bearer ${auth()?.jwtToken}` },
                      })
                      .then((response) => setUser(response.data));
                  })
                  .catch((error) => {
                    let message = String(error.response?.data?.message || error.message);
                    console.error(error);
                    toast.error(message, {
                      position: "top-right",
                      autoClose: 5000,
                      theme: "light",
                    });
                  });
              }}
            >
              {statusText}
            </div>

            <div
              className="deleteButton"
              onClick={() => {
                let url = `${BASE_URL}/user/${params.row.id}`;
                fetch(url, {
                  method: "DELETE",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${auth()?.jwtToken}`,
                  },
                  body: JSON.stringify({ id: params.row.id }),
                })
                  .then((response) => {
                    if (!response.ok) throw new Error("Delete failed");
                    toast.success("User was successfully deleted", {
                      position: "top-right",
                      autoClose: 2000,
                      theme: "light",
                    });
                    return axios.get(`${BASE_URL}/user`, {
                      headers: { Authorization: `Bearer ${auth()?.jwtToken}` },
                    });
                  })
                  .then((response) => setUser(response.data))
                  .catch((error) => {
                    let message = String(error.response?.data?.message || error.message);
                    console.error(error);
                    toast.error(message, {
                      position: "top-right",
                      autoClose: 5000,
                      theme: "light",
                    });
                  });
              }}
            >
              Delete
            </div>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <div className="datatable">
        <ToastContainer />
        <div style={{ marginBottom: "30px" }} className="upper-section-trip">
          <div className="title">
            <h3>Users</h3>
          </div>

          <div className={classes.searchBox}>
            <form>
              <TextField
                type="text"
                onChange={(e) => setSearch(e.target.value)}
                name="search"
                placeholder="Searching user"
                variant="outlined"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
            </form>
          </div>

          <div>
            <button
              onClick={handleExportUsersReport}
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

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              alignContent: "center",
              marginLeft: "40px",
            }}
            className="btn-add"
          >
            <Button
              style={{ height: "50px" }}
              onClick={handleOpenUpload}
              className="link-add"
            >
              Add Users
            </Button>
          </div>
        </div>

        <DataGrid
          className="datagrid"
          rows={
            search === ""
              ? user
              : user.filter((item) => {
                const firstName = item.firstName || "";
                const lastName = item.lastName || "";
                const dob = item.dob || "";
                const churchElder = item.access_level || "";
                return (
                  firstName.toLowerCase().includes(search.toLowerCase()) ||
                  lastName.toLowerCase().includes(search.toLowerCase()) ||
                  dob.toLowerCase().includes(search.toLowerCase()) ||
                  churchElder.toLowerCase().includes(search.toLowerCase())
                );
              })
          }
          columns={skippersColumn.concat(actionColumns)}
          pageSize={9}
          rowsPerPageOptions={[9]}
          checkboxSelection
          getRowId={(row) => row.id} // ensure DataGrid uses your id field
        />
      </div>

      <Dialog open={uploadOpen} onClose={handleCloseUpload} maxWidth="sm" fullWidth>
        <DialogTitle>Upload Users</DialogTitle>
        <DialogContent>
          <p style={{ marginBottom: 12 }}>
            Please upload an Excel/CSV file containing the users you want to import.
          </p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            disabled={uploading}
            style={{ marginTop: 8 }}
          />
          {uploadFile && (
            <p style={{ marginTop: 8, fontSize: 14 }}>
              Selected: <strong>{uploadFile.name}</strong>
            </p>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseUpload} disabled={uploading}>
            Cancel
          </Button>
          <Button
            onClick={handleUploadSubmit}
            color="primary"
            variant="contained"
            disabled={uploading}
          >
            {uploading ? "Uploading..." : "Upload"}
          </Button>
        </DialogActions>
      </Dialog>


      <Dialog open={open} onClose={handleCloseDialog} maxWidth="md">
        <DialogTitle>Documents</DialogTitle>
        <DialogContent>
          <Slider {...settings} ref={sliderRef} initialSlide={currentImage}>
            {images.map((image, index) => (
              <Grid container justifyContent="center" key={index}>
                <Grid item>
                  <img src={image} alt={`Image ${index}`} style={{ width: "100%" }} />
                </Grid>
              </Grid>
            ))}
          </Slider>
        </DialogContent>
        <DialogActions
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "16px",
          }}
        >
          <IconButton
            aria-label="previous"
            onClick={previousImage}
            style={{ color: "#333", padding: "8px", backgroundColor: "#f5f5f5" }}
          >
            <ArrowBackIcon />
          </IconButton>
          <IconButton
            aria-label="next"
            onClick={nextImage}
            style={{ color: "#333", padding: "8px", backgroundColor: "#f5f5f5" }}
          >
            <ArrowForwardIcon />
          </IconButton>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default UsersList;
