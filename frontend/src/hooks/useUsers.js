// import { useState, useEffect, useCallback } from "react";
// import { fetchUsers } from "../api/usersApi";

// export default function useUsers(initialParams = {}) {
//   const [params, setParams] = useState({ page: 1, limit: 10, ...initialParams });
//   const [data, setData] = useState({ data: [], total: 0, page: 1, totalPages: 1 });
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);

//   const load = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const res = await fetchUsers(params);
//       setData(res);
//     } catch (err) {
//       setError(err.response?.data?.message || err.message);
//     } finally {
//       setLoading(false);
//     }
//   }, [params]);

//   useEffect(() => {
//     const delay = setTimeout(load, 400); // debounce search
//     return () => clearTimeout(delay);
//   }, [load]);

//   return { data, loading, error, params, setParams, reload: load };
// }

import { useState, useEffect, useCallback } from "react";
import { fetchUsers } from "../api/usersApi";

export default function useUsers(initialParams = {}) {
  const [params, setParams] = useState({
    page: 1,
    limit: 10, // FORCE 10 PER PAGE
    ...initialParams,
  });

  const [data, setData] = useState({
    data: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchUsers(params);
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    const delay = setTimeout(load, 300);
    return () => clearTimeout(delay);
  }, [load]);

  return {
    data,
    loading,
    error,
    params,
    setParams,
    reload: load,
  };
}
