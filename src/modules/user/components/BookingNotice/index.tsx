import { Alert, Button } from "antd";
import { Link } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { getRefundStatusLabel } from "../../constants";
import type { UserBookingItem } from "../../type";
import { getZaloLink } from "../../utils/booking.utils";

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
}

/** What the guest has to do, or should know, about this booking. */
export function BookingNotice({
  booking,
  onUpdateRefundAccount,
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

  return null;
}
