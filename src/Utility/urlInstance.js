import axios from "axios";

let axiosInstance = axios.create({
  // baseURL:"https://ialabbooking.be.evangadisc.com/api"
  // baseURL: "http://localhost:6370/api",
  // baseURL: "https://iafistlabbooking.be.evangadisc.com/api",
  baseURL: "https://iafistlabbookingtwo.be.evangadisc.com/api",
});
export { axiosInstance };

// Attach the login token to every request that does not already carry one.
// Many server routes now require a logged-in user, and several pages call
// them without passing the header themselves. react-auth-kit keeps the token
// in localStorage under the name given to createStore() in src/index.js.
axiosInstance.interceptors.request.use((config) => {
  try {
    if (!config.headers.Authorization) {
      const token = localStorage.getItem("token");
      if (token) {
        const type = localStorage.getItem("token_type") || "Bearer";
        config.headers.Authorization = `${type} ${token}`;
      }
    }
  } catch (e) {
    /* storage unavailable: send the request without a token */
  }
  return config;
});
