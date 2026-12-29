import { useEffect, useState } from "react";
import {
  Alert,
  App as AntdApp,
  Avatar,
  Button,
  Empty,
  Flex,
  Input,
  Pagination,
  Skeleton,
  Tag,
  Typography,
} from "antd";
import { UserOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useAuth } from "@shared/hooks/useAuth";
import { AUTH_TOKEN_REFRESHED_EVENT } from "@shared/services/axiosClient";
import { useAuthModalStore } from "@shared/stores/authModal.store";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import { resolveMediaUrl } from "@shared/utils/media";
import {
  createLocationQuestion,
  getLocationQuestions,
} from "../../../api/location.api";
import { LOCATION_QUERY_KEYS } from "../../../constants/queryKeys";
import "./style.scss";

const { Text } = Typography;

const PAGE_SIZE = 5;
const MAX_LENGTH = 500;

interface LocationQuestionsSectionProps {
  readonly locationId: number;
  readonly isOwner: boolean;
}

export const LocationQuestionsSection = (
  props: LocationQuestionsSectionProps,
) => {
  const { user, isBootstrapping } = useAuth();
  const viewerId = user?.id ?? null;

  // A new viewer or location starts over: page, draft and private questions.
  return (
    <LocationQuestions
      key={`${props.locationId}-${viewerId}`}
      {...props}
      viewerId={viewerId}
      isViewerKnown={!isBootstrapping}
    />
  );
};

interface LocationQuestionsProps extends LocationQuestionsSectionProps {
  readonly viewerId: number | null;
  readonly isViewerKnown: boolean;
}

const LocationQuestions = ({
  locationId,
  isOwner,
  viewerId,
  isViewerKnown,
}: LocationQuestionsProps) => {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const [page, setPage] = useState(1);
  const [content, setContent] = useState("");

  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: LOCATION_QUERY_KEYS.questions(locationId, viewerId, page),
    queryFn: () => getLocationQuestions(locationId, { page, limit: PAGE_SIZE }),
    enabled: isViewerKnown,
  });

  // An expired token is answered as a guest, without my waiting questions.
  useEffect(() => {
    const reload = () => {
      void queryClient.invalidateQueries({
        queryKey: LOCATION_QUERY_KEYS.locationQuestions(locationId),
      });
    };
    window.addEventListener(AUTH_TOKEN_REFRESHED_EVENT, reload);
    return () => window.removeEventListener(AUTH_TOKEN_REFRESHED_EVENT, reload);
  }, [queryClient, locationId]);

  const askMutation = useMutation({
    mutationFn: createLocationQuestion,
    onSuccess: () => {
      message.success("Đã gửi câu hỏi tới chủ phòng.");
      setContent("");
      setPage(1);
      return queryClient.invalidateQueries({
        queryKey: LOCATION_QUERY_KEYS.locationQuestions(locationId),
      });
    },
    onError: (error) =>
      message.error(extractApiErrorMessage(error, "Không thể gửi câu hỏi.")),
  });

  const renderAsk = () => {
    if (isOwner || !isViewerKnown) return null;
    if (viewerId === null) {
      return (
        <div>
          <Button onClick={() => openAuthModal("signin")}>
            Đăng nhập để đặt câu hỏi
          </Button>
        </div>
      );
    }
    return (
      <form
        className="location-questions__form"
        onSubmit={(event) => {
          event.preventDefault();
          askMutation.mutate({ locationId, content: content.trim() });
        }}
      >
        <label htmlFor="location-question">Câu hỏi của bạn</label>
        <Input.TextArea
          id="location-question"
          aria-describedby="location-question-hint"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          disabled={askMutation.isPending}
          maxLength={MAX_LENGTH}
          showCount
          rows={3}
          placeholder="Ví dụ: Phòng có chỗ đỗ ô tô không?"
        />
        <p id="location-question-hint" className="location-questions__hint">
          Câu hỏi hiện công khai khi được trả lời. Không ghi số điện thoại,
          email hoặc liên kết.
        </p>
        <Button
          type="primary"
          htmlType="submit"
          loading={askMutation.isPending}
          disabled={!content.trim()}
        >
          Gửi câu hỏi
        </Button>
      </form>
    );
  };

  const renderList = () => {
    if (isError) {
      return (
        <Alert
          type="error"
          showIcon
          title="Không tải được hỏi đáp."
          action={
            <Button
              size="small"
              loading={isFetching}
              onClick={() => void refetch()}
            >
              Thử lại
            </Button>
          }
        />
      );
    }
    if (isPending) return <Skeleton active paragraph={{ rows: 3 }} />;
    if (data.data.length === 0) {
      return (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Chưa có câu hỏi nào"
        />
      );
    }
    return (
      <ul className="location-questions__list">
        {data.data.map((question) => (
          <li key={question.id} className="location-questions__item">
            <Flex align="center" gap={10} wrap="wrap">
              <Avatar
                size={32}
                icon={<UserOutlined />}
                src={
                  question.asker.avatarUrl
                    ? resolveMediaUrl(question.asker.avatarUrl)
                    : undefined
                }
              />
              <Text strong>{question.asker.fullName || "Khách StayHub"}</Text>
              <span className="location-questions__date tabular-nums">
                {dayjs(question.createdAt).format("DD/MM/YYYY")}
              </span>
              {question.isMine && question.answer === null && (
                <Tag>Chờ chủ phòng trả lời</Tag>
              )}
            </Flex>
            <p>{question.content}</p>
            {question.answer !== null && (
              <div className="location-questions__answer">
                <Text strong>Chủ phòng trả lời</Text>
                {question.answeredAt && (
                  <span className="location-questions__date tabular-nums">
                    {" · "}
                    {dayjs(question.answeredAt).format("DD/MM/YYYY")}
                  </span>
                )}
                <p>{question.answer}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="location-questions">
      <h2>Hỏi đáp</h2>
      {renderAsk()}
      {renderList()}
      {(data?.meta.total ?? 0) > PAGE_SIZE && (
        <Pagination
          current={page}
          pageSize={PAGE_SIZE}
          total={data?.meta.total}
          onChange={setPage}
          showSizeChanger={false}
        />
      )}
    </div>
  );
};
