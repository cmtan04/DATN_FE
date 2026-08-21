import { Modal, Button, DatePicker, InputNumber } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { Booking } from "../../type";
import { statusConfig } from "../../constants";

const { RangePicker } = DatePicker;

interface BookingModifyModalProps {
  booking: Booking | null;
  modifyDates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null;
  modifyGuests: number;
  setModifyDates: (dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null) => void;
  setModifyGuests: (guests: number) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function BookingModifyModal({
  booking,
  modifyDates,
  modifyGuests,
  setModifyDates,
  setModifyGuests,
  onSave,
  onCancel,
}: BookingModifyModalProps) {
  if (!booking) return null;

  const modifyNights =
    modifyDates?.[0] && modifyDates?.[1]
      ? Math.max(1, modifyDates[1].diff(modifyDates[0], "day"))
      : booking.nights;

  const modifyTotal = Math.round(booking.pricePerNight * modifyNights * 1.1);

  return (
    <Modal
      open={!!booking}
      onCancel={onCancel}
      className="modify-modal"
      title="Chỉnh sửa đặt phòng"
      width={520}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          Hủy bỏ
        </Button>,
        <Button
          key="save"
          type="primary"
          icon={<CheckCircleOutlined />}
          onClick={onSave}
          disabled={!modifyDates?.[0] || !modifyDates?.[1]}
        >
          Lưu thay đổi
        </Button>,
      ]}
    >
      <div className="modify-modal__hotel-row">
        <img src={booking.hotelImg} alt={booking.hotelName} />
        <div>
          <h4>{booking.hotelName}</h4>
          <p>
            {booking.roomName} · {booking.roomSize}
          </p>
          <p style={{ marginTop: 4 }}>
            <span className={`status-tag ${booking?.status || "pending"}`}>
              {statusConfig[booking?.status]?.label || booking?.status || "Chờ xử lý"}
            </span>
          </p>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <label className="modal-form-label">Thay đổi ngày lưu trú</label>
        <RangePicker
          value={modifyDates}
          onChange={(val) =>
            setModifyDates(val as [dayjs.Dayjs | null, dayjs.Dayjs | null])
          }
          format="DD/MM/YYYY"
          style={{ width: "100%" }}
          disabledDate={(d) => d.isBefore(dayjs(), "day")}
        />
      </div>

      <div style={{ marginBottom: 20 }}>
        <label className="modal-form-label">Số khách</label>
        <InputNumber
          min={1}
          max={10}
          value={modifyGuests}
          onChange={(v) => setModifyGuests(v || 1)}
          addonAfter="người lớn"
          style={{ width: "100%" }}
        />
      </div>

      <div className="modal-price-summary">
        <div className="row">
          <span>
            ${booking.pricePerNight} × {modifyNights} đêm
          </span>
          <strong>
            ${(booking.pricePerNight * modifyNights).toLocaleString()}
          </strong>
        </div>
        <div className="row">
          <span>Thuế & phí (10%)</span>
          <strong>
            ${Math.round(booking.pricePerNight * modifyNights * 0.1)}
          </strong>
        </div>
        <div className="total-row">
          <span>Tổng mới</span>
          <strong>${modifyTotal.toLocaleString()}</strong>
        </div>
      </div>
    </Modal>
  );
}
