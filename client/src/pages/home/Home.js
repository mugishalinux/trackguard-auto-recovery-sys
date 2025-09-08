import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthUser } from "react-auth-kit";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../../components/sidebar/AdminSidebar";
import Navbar from "../../components/navbar/Navbar";
import FullScreenLoader from "../../components/loader/FullScreenLoader";
import Widget from "../../components/widget/Widget";
import Featured from "../../components/featured/Featured";
import Chart from "../../components/chart/Chart";

import { BASE_URL } from "../../config/baseUrl";

const Home = () => {
  const navigate = useNavigate();
  const auth = useAuthUser();

  const [isLoading, setIsLoading] = useState(true);
  const [usersCount, setUsersCount] = useState(0);
  const [claimsCount, setClaimsCount] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [datas, setDatas] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const me = auth();
        if (!me?.jwtToken) {
          navigate("/login");
          return;
        }

        const headers = { Authorization: `Bearer ${me.jwtToken}` };

        // Grab everything in parallel
        const [usersRes, claimsRes, todayRes, monthsRes] = await Promise.all([
          axios.get(`${BASE_URL}/user`, { headers }),                     // list of users
          axios.get(`${BASE_URL}/claim`, { headers }),                    // list of claims
          axios.get(`${BASE_URL}/claim/get/created/today`, { headers }),  // number (today)
          axios.get(`${BASE_URL}/claim/get/depend/months`, { headers }),  // [{ name, Total }, ...]
        ]);

        setUsersCount(Array.isArray(usersRes.data) ? usersRes.data.length : 0);
        setClaimsCount(Array.isArray(claimsRes.data) ? claimsRes.data.length : 0);
        setTodayCount(Number(todayRes.data || 0));
        setDatas(Array.isArray(monthsRes.data) ? monthsRes.data : []);
      } catch (err) {
        console.error("Dashboard load failed:", err);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [auth, navigate]);

  if (isLoading) return <FullScreenLoader />;

  const user = auth();

  return (
    <div className="home">
      <AdminSidebar />
      <div className="homeContainer">
        <Navbar imageUrl={user?.profile} style={{ marginBottom: "50px" }} />

        <div className="widgets">
          <Widget type="Users" amount={usersCount} />
          <Widget type="Claims" amount={claimsCount} />
        </div>

        <div className="charts">
          <Featured todayIncome={todayCount} percentage={0} />
          <Chart
            title="Last 6 Months (Claims added)"
            aspect={2 / 1}
            data={datas}
          />
        </div>
      </div>
    </div>
  );
};

export default Home;
