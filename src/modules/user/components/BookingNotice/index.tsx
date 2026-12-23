import { Alert, Button } from "antd";
import { Link } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { getRefundStatusLabel, NO_SHOW_STATE_LABELS } from "../../constants";
import { BookingStatus, type UserBookingItem } from "../../type";
import { formatDateTime, getZaloLink } from "../../utils/booking.utils";

const SupportContact = ({ zalo }: { readonly zalo?: string | null }) => {
  if (!zalo) return <Link to={ROUTER_PATH.SUPPORT}>Trang Hỗ trợ</Link>;
  const href = getZaloLink(zalo);
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      Nhắn Zalo hỗ trợ
    </a>
  ) : (
    <span>{zalo}</span>
  );
};

interface BookingNoticeProps {
  readonly booking: UserBookingItem;
  readonly onUpdateRefundAccount?: (booking: UserBookingItem) => void;
  readonly onClaimArrival?: (booking: UserBookingItem) => void;
}

/** What the guest has to do, or should know, about this booking. */
export function BookingNotice({
  booking,
  onUpdateRefundAccount,
  onClaimArrival,
}: BookingNoticeProps) {
  if (booking.refundStatus === "NEEDS_BANK_INFO") {
    return (
      <Alert
        type="warning"
        showIcon
        title={getRefundStatusLabel(booking.refundStatus)}
        description={booking.refundBankUpdateReason}
        action={
          onUpdateRefundAccount && (
            <Button
              type="primary"
              size="small"
              onClick={() => onUpdateRefundAccount(booking)}
            >
              Cập nhật tài khoản
            </Button>
          )
        }
      />
    );
  }

  if (booking.refundStatus === "REJECTED") {
    return (
      <Alert
        type="error"
        showIcon
        title={getRefundStatusLabel(booking.refundStatus)}
        description={
          <>
            {booking.refundRejectReason && <div>{booking.refundRejectReason}</div>}
            <div>
              Cần hỗ trợ: <SupportContact zalo={booking.supportZalo} />
            </div>
          </>
        }
      />
    );
  }

  if (booking.status === BookingStatus.NO_SHOW && booking.noShowState) {
    return (
      <Alert
        type={booking.canClaimArrival ? "warning" : "info"}
        showIcon
        title={`Báo không đến: ${NO_SHOW_STATE_LABELS[booking.noShowState]}`}
        description={
          booking.canClaimArrival &&
          booking.guestDeadline && (
            <>
              Phản hồi trước{" "}
              <strong className="tabular-nums">
                {formatDateTime(booking.guestDeadline).trim()}
              </strong>
              , nếu không bạn sẽ mất tiền cọc.
            </>
          )
        }
        action={
          booking.canClaimArrival &&
          onClaimArrival && (
            <Button
              type="primary"
              size="small"
              onClick={() => onClaimArrival(booking)}
            >
              Tôi đã đến
            </Button>
          )
        }
      />
    );
  }

  return null;
}
