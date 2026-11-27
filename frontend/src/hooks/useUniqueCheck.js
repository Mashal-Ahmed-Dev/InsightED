import { useState, useEffect } from "react";
import { checkUnique } from "../api/usersApi";
import useDebounce from "./useDebounce";

export default function useUniqueCheck(field, value, excludeId) {
  const [status, setStatus] = useState({ loading: false, valid: true, message: "" });
  const debouncedValue = useDebounce(value ? value.toLowerCase() : "", 500);

  useEffect(() => {
    if (!debouncedValue) {
      setStatus({ loading: false, valid: true, message: "" });
      return;
    }
    let active = true;

    (async () => {
      try {
        setStatus({ loading: true, valid: false, message: "" });
        const lowerValue = debouncedValue.toLowerCase();
        // Map 'cnic' to 'userId' for API
        const apiField = field === 'cnic' ? 'userId' : field;
        const res = await checkUnique(apiField, lowerValue, excludeId);
        if (!active) return;
        setStatus({
          loading: false,
          valid: res.unique,
          message: res.unique ? "" : `${field} already taken`,
        });
      } catch (err) {
        if (!active) return;
        setStatus({
          loading: false,
          valid: false,
          message: "Validation failed",
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [debouncedValue, field, excludeId]);

  return status;
}
