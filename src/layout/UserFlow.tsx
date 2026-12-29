import { Outlet } from "react-router";

const UserFlow = () => {
  return (
    <div className="nr-shell min-h-dvh">
      <main
        className="h-dvh overflow-y-auto overflow-x-hidden
    [-webkit-overflow-scrolling:touch]
    [scrollbar-width:none]
    [&::-webkit-scrollbar]:hidden"
      >
        <Outlet />
      </main>
    </div>
  );
};

export default UserFlow;
