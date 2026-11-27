import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ManageAccountsPage from "../pages/Dashboards/MasterAdmin/ManageAccountsPage";
import { Provider } from "react-redux";
import { store } from "../../store/store";
import * as usersApi from "../../api/usersApi";

jest.mock("../../api/usersApi");

describe("Manage Accounts Page", () => {
  test("create and delete user flow", async () => {
    usersApi.fetchUsers.mockResolvedValue({ data: [], total: 0 });
    usersApi.checkUnique.mockResolvedValue({ unique: true });
    usersApi.fetchUserById.mockResolvedValue({});
    usersApi.deleteUser.mockResolvedValue({ message: "Deleted" });

    render(
      <Provider store={store}>
        <ManageAccountsPage />
      </Provider>
    );

    // Wait for table to load
    await waitFor(() => expect(usersApi.fetchUsers).toHaveBeenCalled());

    // Simulate delete button click
    const deleteButton = await screen.findByText(/delete/i);
    fireEvent.click(deleteButton);

    const confirmButton = await screen.findByText(/confirm/i);
    fireEvent.click(confirmButton);

    await waitFor(() => expect(usersApi.deleteUser).toHaveBeenCalled());
  });
});
