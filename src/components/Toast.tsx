import useToastStore from "../store/toastStore";

const Toast = () => {
  const message = useToastStore((state) => state.message);
  const type = useToastStore((state) => state.type);

  if (!message) return null;

  return (
    <div
      className={`fixed left-4 right-4 top-4 z-[100] rounded-lg px-4 py-3 text-white shadow-lg sm:left-auto sm:right-6 sm:top-6 sm:w-fit sm:px-6 ${
        type === "success"
          ? "bg-green-500"
          : type === "error"
          ? "bg-red-500"
          : "bg-gray-800"
      }`}
    >
      {message}
    </div>
  );
};

export default Toast;