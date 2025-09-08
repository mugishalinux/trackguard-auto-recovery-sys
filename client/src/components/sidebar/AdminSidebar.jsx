import "./sidebar.scss";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";

import { Link } from "react-router-dom";
import { DarkModeContext } from "../../context/darkModeContext";
import { useSignOut } from "react-auth-kit";
import { useContext, useState, useEffect } from "react";
import CategoryIcon from "@mui/icons-material/Category";
import GirlIcon from "@mui/icons-material/Girl";
import ChurchIcon from "@mui/icons-material/Church";
import { useAuthUser } from "react-auth-kit";
import LibraryBooksIcon from "@mui/icons-material/LibraryBooks";

const AdminSidebar = () => {
  const auth = useAuthUser();
  const signOut = useSignOut();
  const { dispatch } = useContext(DarkModeContext);
  const [isAdmin, setIsAdmin] = useState(false);

  const handleLogout = () => {
    signOut();
  };

  useEffect(() => {
    const level =
      auth()?.access_level ||
      auth()?.user?.access_level ||
      localStorage.getItem("access_level");
    setIsAdmin(String(level).toLowerCase() === "admin");
  }, [auth]);

  return (
    <div className="sidebar">
      <div className="top">
        <div style={{ textDecoration: "none" }}>
          <span className="logo">Admin Portal</span>
        </div>
      </div>
      <hr />
      <div className="center">
        <ul>
          <p className="title">MAIN</p>

          {/* Dashboard: clickable only for admins */}
          {isAdmin ? (
            <Link to="/home" style={{ textDecoration: "none" }}>
              <li>
                <DashboardIcon className="icon" />
                <span>Dashboard</span>
              </li>
            </Link>
          ) : (
            <li
              aria-disabled="true"
              title="Admins only"
              style={{
                opacity: 0.5,
                cursor: "not-allowed",
                userSelect: "none",
                pointerEvents: "none",
              }}
            >
              <DashboardIcon className="icon" />
              <span>Dashboard</span>
            </li>
          )}

          <p className="title">LISTS</p>

          {isAdmin && (
            <Link to="/user" style={{ textDecoration: "none" }}>
              <li>
                <PersonOutlineIcon className="icon" />
                <span>Users</span>
              </li>
            </Link>
          )}

          {isAdmin && (
            <Link to="/claims" style={{ textDecoration: "none" }}>
              <li>
                <ChurchIcon className="icon" />
                <span>Claims</span>
              </li>
            </Link>
          )}

          {!isAdmin && (
            <Link to="/claims" style={{ textDecoration: "none" }}>
              <li>
                <ChurchIcon className="icon" />
                <span>Claims</span>
              </li>
            </Link>
          )}

          <Link to="/" onClick={handleLogout} style={{ textDecoration: "none" }}>
            <li>
              <ExitToAppIcon className="icon" />
              <span>Logout</span>
            </li>
          </Link>
        </ul>
      </div>
      <div className="bottom">
        <div
          className="colorOption"
          onClick={() => dispatch({ type: "LIGHT" })}
        ></div>
        <div
          className="colorOption"
          onClick={() => dispatch({ type: "DARK" })}
        ></div>
      </div>
    </div>
  );
};

export default AdminSidebar;
