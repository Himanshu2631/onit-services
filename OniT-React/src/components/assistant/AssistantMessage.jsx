import AssistantActions from './AssistantActions'

// Renders message text strictly as plain React text nodes — never raw HTML.
export default function AssistantMessage({ message, onSendQuick, onClosePanel, onFeedback }) {
  const isUser = message.role === 'user'

  return (
    <div className={'assist-msg' + (isUser ? ' is-user' : ' is-bot')}>
      <div className="assist-bubble">
        <p className="whitespace-pre-line">{message.text}</p>
        {!isUser && message.cards?.length > 0 && (
          <AssistantActions
            cards={message.cards}
            onSendQuick={onSendQuick}
            onClosePanel={onClosePanel}
            onFeedback={onFeedback}
          />
        )}
      </div>

      {!isUser && message.quickReplies?.length > 0 && (
        <div className="assist-replies" role="group" aria-label="Quick replies">
          {message.quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              className="assist-chip"
              onClick={() => onSendQuick?.(reply)}
            >
              {reply}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
