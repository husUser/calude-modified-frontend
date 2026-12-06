import { axiosInstance } from "./urlInstance";

// axios ships as an ES module, which CRA's jest cannot load, so use a tiny
// stand-in that only records the interceptors added to the instance.
jest.mock("axios", () => {
  const handlers = [];
  return {
    __esModule: true,
    default: {
      create: () => ({
        interceptors: {
          request: { handlers, use: (fulfilled) => handlers.push({ fulfilled }) },
        },
      }),
    },
  };
});

// Run a request through the instance's own request interceptors only.
const configAfterInterceptors = async (config) => {
  let cfg = { headers: {}, ...config };
  for (const h of axiosInstance.interceptors.request.handlers) {
    if (h) cfg = await h.fulfilled(cfg);
  }
  return cfg;
};

describe("axiosInstance token interceptor", () => {
  afterEach(() => localStorage.clear());

  test("adds the stored login token when the request has none", async () => {
    localStorage.setItem("token", "abc.def.ghi");
    localStorage.setItem("token_type", "Bearer");
    const cfg = await configAfterInterceptors({ url: "/user/allUsers" });
    expect(cfg.headers.Authorization).toBe("Bearer abc.def.ghi");
  });

  test("keeps a header the page already set", async () => {
    localStorage.setItem("token", "abc.def.ghi");
    const cfg = await configAfterInterceptors({
      headers: { Authorization: "Bearer own" },
    });
    expect(cfg.headers.Authorization).toBe("Bearer own");
  });

  test("sends no header when nobody is logged in", async () => {
    const cfg = await configAfterInterceptors({ url: "/user/login" });
    expect(cfg.headers.Authorization).toBeUndefined();
  });
});
