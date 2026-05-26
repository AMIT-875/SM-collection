import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { rupee } from "../components/ProductCard";
import api from "../utils/axios";
import { toArray } from "../utils/data";

const badgeClass = {
  Pending: "bg-gray-100 text-gray-700",
  Packed: "bg-blue-100 text-blue-700",
  Shipped: "bg-orange-100 text-orange-700",
  "Out for Delivery": "bg-orange-100 text-orange-700",
  Delivered: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700"
};

const ShippingBadge = ({ status }) => {
  const label = status || "Pending";
  return <span className={`inline-flex px-3 py-1 text-xs font-bold uppercase ${badgeClass[label] || badgeClass.Pending}`}>{label}</span>;
};

const getShippingStatus = (order) => order.shippingStatus || (["Shipped", "Delivered", "Cancelled"].includes(order.status) ? order.status : "Pending");

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    api.get("/orders/my").then(({ data }) => setOrders(toArray(data))).catch((error) => toast.error(error.response?.data?.message || "Could not load orders", { id: "my-orders-load-error" }));
  }, []);
  const requestReturn = async (orderId) => {
    const reason = window.prompt("Reason for return");
    if (!reason) return;
    try {
      const { data } = await api.post(`/orders/${orderId}/return`, { reason });
      setOrders((prev) => prev.map((order) => (order._id === orderId ? data : order)));
      toast.success("Return requested");
    } catch (error) {
      toast.error(error.response?.data?.message || "Return request failed");
    }
  };
  const downloadInvoice = async (order) => {
    try {
      const { data } = await api.get(`/orders/${order._id}/invoice`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${order.invoiceNumber || order._id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Invoice download failed");
    }
  };
  return (
    <div className="bg-softGray py-14">
    <div className="container-pad">
      <h1 className="font-display text-5xl font-semibold">My Orders</h1>
      <div className="mt-8 space-y-5">
        {orders.map((order) => <div key={order._id} className="bg-white p-6 shadow-[0_24px_60px_rgba(17,17,17,0.05)]">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div><p className="font-bold">Order #{order._id}</p><p className="text-sm text-mutedText">{new Date(order.createdAt).toLocaleDateString()}</p></div>
            <div className="flex flex-wrap items-center gap-3"><b>{rupee(order.total)}</b><span className="bg-gold/15 px-3 py-1 text-xs font-bold uppercase text-gold">{order.status}</span><ShippingBadge status={getShippingStatus(order)} /></div>
          </div>
          <div className="mt-4 grid gap-3 bg-softGray p-4 text-sm md:grid-cols-2">
            <p><b>Payment:</b> {order.paymentMethod || "COD"} ({order.paymentStatus || "pending"})</p>
            <p><b>Courier:</b> {order.courierName || "Not assigned"}</p>
            <p><b>Tracking No:</b> {order.trackingNumber || "Not available"}</p>
            {order.trackingUrl ? <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="btn-outline w-fit py-2">Track Order</a> : <p><b>Tracking:</b> Not available</p>}
            {order.estimatedDeliveryDate && <p><b>Estimated delivery:</b> {new Date(order.estimatedDeliveryDate).toLocaleDateString()}</p>}
            <p><b>Return:</b> {order.returnStatus || "none"} | <b>Refund:</b> {order.refundStatus || "none"}</p>
          </div>
          <div className="mt-4 space-y-2">{order.items.map((item) => <p key={`${order._id}-${item.product}`} className="text-sm text-mutedText">{item.product_name} x {item.quantity}</p>)}</div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => downloadInvoice(order)} className="btn-outline">Download Invoice</button>
            {order.returnStatus === "none" && <button onClick={() => requestReturn(order._id)} className="btn-black">Request Return</button>}
          </div>
        </div>)}
        {!orders.length && <div className="bg-white p-12 text-center font-semibold text-mutedText">No orders yet</div>}
      </div>
    </div>
    </div>
  );
};

export default MyOrders;
