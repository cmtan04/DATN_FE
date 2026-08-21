export const HighlightedText = ({
  text,
  keyword,
}: {
  text: string;
  keyword: string;
}) => {
  const trimmed = keyword.trim();

  if (!trimmed) {
    return <>{text}</>;
  }

  const escapedKeyword = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escapedKeyword})`, "gi"));

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark key={index}>{part}</mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
};
