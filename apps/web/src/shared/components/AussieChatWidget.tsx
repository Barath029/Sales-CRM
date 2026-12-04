import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Fab,
  IconButton,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Close as CloseIcon,
  DeleteOutline as ClearIcon,
  Send as SendIcon,
} from '@mui/icons-material';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';

const AussieLogoIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Gemini-style 4-point star crest */}
    <path
      d="M16 2.5L17.4 6.1L21 7.5L17.4 8.9L16 12.5L14.6 8.9L11 7.5L14.6 6.1L16 2.5Z"
      fill="#FDE68A"
    />
    {/* Sleek AI bot visor / chat head */}
    <rect
      x="5.5"
      y="12"
      width="21"
      height="14.5"
      rx="6.5"
      fill="#FFFFFF"
      fillOpacity="0.96"
    />
    {/* Side ear nodes */}
    <rect x="3" y="16.5" width="2" height="5.5" rx="1" fill="#D1B8FF" />
    <rect x="27" y="16.5" width="2" height="5.5" rx="1" fill="#D1B8FF" />
    {/* Glowing AI eyes */}
    <circle cx="12" cy="19" r="2.1" fill="#0284C7" />
    <circle cx="20" cy="19" r="2.1" fill="#0284C7" />
    <circle cx="12.7" cy="18.3" r="0.65" fill="#FFFFFF" />
    <circle cx="20.7" cy="18.3" r="0.65" fill="#FFFFFF" />
    {/* Friendly smile arc */}
    <path
      d="M13.2 22.8C14.1 23.8 17.9 23.8 18.8 22.8"
      stroke="#0284C7"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

interface Message {
  role: 'user' | 'model';
  text: string;
}

const STARTER_PROMPTS = [
  'How do I import Excel contacts?',
  'How do pipeline stages & Win % work?',
  'How do I schedule deal reminders?',
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Tokenize `code`, **bold**, and *italic* safely without dangerouslySetInnerHTML
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <Box
          key={idx}
          component="code"
          sx={{
            bgcolor: '#F3EEFC',
            color: brandColors.electricViolet,
            px: 0.6,
            py: 0.1,
            borderRadius: 0.75,
            fontSize: '0.74rem',
            fontFamily: 'monospace',
            fontWeight: 600,
          }}
        >
          {part.slice(1, -1)}
        </Box>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <Box key={idx} component="strong" sx={{ fontWeight: 700, color: brandColors.midnight }}>
          {part.slice(2, -2)}
        </Box>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <Box key={idx} component="em" sx={{ fontStyle: 'italic', color: brandColors.royalIndigo }}>
          {part.slice(1, -1)}
        </Box>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedAssistantText: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.55 }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <Box key={idx} sx={{ height: 4 }} />;
        }

        // Markdown headings: #, ##, ###
        const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
        if (headingMatch) {
          return (
            <Typography
              key={idx}
              variant="subtitle2"
              sx={{
                fontSize: headingMatch[1].length === 1 ? '0.88rem' : '0.83rem',
                fontWeight: 700,
                color: brandColors.electricViolet,
                bgcolor: '#F8F4FF',
                borderLeft: `3px solid ${brandColors.electricViolet}`,
                px: 1,
                py: 0.35,
                borderRadius: '0 6px 6px 0',
                mt: idx > 0 ? 0.6 : 0,
              }}
            >
              {renderInlineFormatting(headingMatch[2])}
            </Typography>
          );
        }

        // Numbered section heading like "1. **Managing Stages**:"
        const numberedHeadingMatch = line.match(/^(\d+\.)\s+\*\*([^*]+)\*\*:?\s*(.*)$/);
        if (numberedHeadingMatch) {
          return (
            <Box key={idx} sx={{ mt: idx > 0 ? 0.75 : 0 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.6,
                  bgcolor: '#F8F4FF',
                  borderLeft: `3px solid ${brandColors.electricViolet}`,
                  px: 1,
                  py: 0.35,
                  borderRadius: '0 6px 6px 0',
                }}
              >
                <Typography
                  component="span"
                  sx={{ fontSize: '0.78rem', fontWeight: 800, color: brandColors.electricViolet }}
                >
                  {numberedHeadingMatch[1]}
                </Typography>
                <Typography
                  component="span"
                  sx={{ fontSize: '0.81rem', fontWeight: 700, color: brandColors.midnight }}
                >
                  {numberedHeadingMatch[2]}
                </Typography>
              </Box>
              {numberedHeadingMatch[3] && (
                <Typography variant="body2" sx={{ fontSize: '0.79rem', lineHeight: 1.48, pl: 1.2, mt: 0.35 }}>
                  {renderInlineFormatting(numberedHeadingMatch[3])}
                </Typography>
              )}
            </Box>
          );
        }

        // Numbered list item: "1. Do something"
        const numberedMatch = line.match(/^(\d+\.)\s+(.+)$/);
        if (numberedMatch) {
          return (
            <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75, pl: 0.5 }}>
              <Typography
                component="span"
                sx={{ fontSize: '0.78rem', fontWeight: 700, color: brandColors.electricViolet, minWidth: 16 }}
              >
                {numberedMatch[1]}
              </Typography>
              <Typography variant="body2" sx={{ fontSize: '0.79rem', lineHeight: 1.48, color: brandColors.midnight }}>
                {renderInlineFormatting(numberedMatch[2])}
              </Typography>
            </Box>
          );
        }

        // Bullet point: "- ..." or "* ..." or "• ..."
        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.85, pl: 1.25 }}>
              <Box
                sx={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  bgcolor: brandColors.electricViolet,
                  mt: '7px',
                  flexShrink: 0,
                }}
              />
              <Typography variant="body2" sx={{ fontSize: '0.79rem', lineHeight: 1.48, color: brandColors.midnight }}>
                {renderInlineFormatting(bulletMatch[1])}
              </Typography>
            </Box>
          );
        }

        // Normal paragraph
        return (
          <Typography key={idx} variant="body2" sx={{ fontSize: '0.8rem', lineHeight: 1.48, color: brandColors.midnight }}>
            {renderInlineFormatting(line)}
          </Typography>
        );
      })}
    </Box>
  );
};

export const AussieChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: "Hi! I'm Aussie, your Sales CRM AI assistant. Ask me anything about Pipelines, Contacts, Companies, Activities, Reports, or Settings.",
    },
  ]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const nextMessages: Message[] = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const compactHistory = messages
        .slice(1) // omit initial greeting to save tokens
        .slice(-4)
        .map((m) => ({ role: m.role, text: m.text.slice(0, 250) }));

      const res = await api.post('/assistant/chat', {
        message: text,
        history: compactHistory,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: res.data?.reply || 'Sorry, I could not generate a response.' },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: err.response?.data?.error || 'Unable to reach Aussie right now. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: 'model',
        text: "Chat cleared. How can I help you with your Sales CRM?",
      },
    ]);
  };

  return (
    <>
      {open && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: { xs: 136, md: 84 },
            right: { xs: 14, md: 24 },
            width: 400,
            maxWidth: 'calc(100vw - 28px)',
            height: 520,
            maxHeight: { xs: 'calc(100vh - 154px)', md: 'calc(100vh - 108px)' },
            borderRadius: 3,
            border: '1px solid #ECE4F7',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 1300,
          }}
        >
          {/* Header */}
          <Box
            sx={{
              px: 2,
              py: 1.5,
              bgcolor: brandColors.midnight,
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 55%, #EC4899 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.35)',
                }}
              >
                <AussieLogoIcon size={22} />
              </Box>
              <Box>
                <Typography variant="subtitle2" fontWeight={700} sx={{ lineHeight: 1.15 }}>
                  Aussie
                </Typography>
                <Typography variant="caption" sx={{ color: brandColors.pastelLilac, fontSize: '0.68rem' }}>
                  Sales CRM AI Assistant
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
              <Tooltip title="Clear chat">
                <IconButton size="small" onClick={handleReset} sx={{ color: 'rgba(255,255,255,0.75)' }}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: '#FFFFFF' }}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {/* Messages */}
          <Box
            sx={{
              flex: 1,
              overflowY: 'auto',
              p: 1.75,
              bgcolor: '#FAF8FD',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.25,
            }}
          >
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <Box
                  key={idx}
                  sx={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '86%',
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    bgcolor: isUser ? brandColors.electricViolet : '#FFFFFF',
                    color: isUser ? '#FFFFFF' : brandColors.midnight,
                    border: isUser ? 'none' : '1px solid #ECE4F7',
                    boxShadow: '0 1px 2px rgba(11, 7, 32, 0.04)',
                  }}
                >
                  {isUser ? (
                    <Typography
                      variant="body2"
                      sx={{ fontSize: '0.8rem', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}
                    >
                      {m.text}
                    </Typography>
                  ) : (
                    <FormattedAssistantText text={m.text} />
                  )}
                </Box>
              );
            })}

            {messages.length === 1 && !loading && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>
                {STARTER_PROMPTS.map((prompt) => (
                  <Chip
                    key={prompt}
                    label={prompt}
                    size="small"
                    onClick={() => sendMessage(prompt)}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: '#FFFFFF',
                      border: '1px solid #D1B8FF',
                      color: brandColors.electricViolet,
                      fontWeight: 600,
                      fontSize: '0.7rem',
                      '&:hover': { bgcolor: brandColors.tintMist },
                    }}
                  />
                ))}
              </Box>
            )}

            {loading && (
              <Box sx={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 1, px: 1 }}>
                <CircularProgress size={16} sx={{ color: brandColors.electricViolet }} />
                <Typography variant="caption" color="text.secondary">
                  Aussie is thinking...
                </Typography>
              </Box>
            )}
            <div ref={bottomRef} />
          </Box>

          {/* Input Bar */}
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            sx={{
              p: 1.25,
              bgcolor: '#FFFFFF',
              borderTop: '1px solid #ECE4F7',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Ask Aussie anything about the CRM..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, fontSize: '0.82rem' } }}
            />
            <IconButton
              type="submit"
              disabled={!input.trim() || loading}
              sx={{
                bgcolor: brandColors.electricViolet,
                color: '#FFFFFF',
                '&:hover': { bgcolor: brandColors.royalIndigo },
                '&.Mui-disabled': { bgcolor: '#E5E7EB', color: '#9CA3AF' },
              }}
            >
              <SendIcon fontSize="small" />
            </IconButton>
          </Box>
        </Paper>
      )}

      {/* Floating Aussie Button */}
      <Tooltip title="Ask Aussie AI" placement="left">
        <Fab
          onClick={() => setOpen((prev) => !prev)}
          sx={{
            position: 'fixed',
            bottom: { xs: 74, md: 22 },
            right: { xs: 14, md: 24 },
            background: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 55%, #EC4899 100%)',
            color: '#FFFFFF',
            border: '2px solid rgba(255,255,255,0.75)',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            '&:hover': {
              background: 'linear-gradient(135deg, #0369A1 0%, #0284C7 55%, #DB2777 100%)',
              transform: 'scale(1.06)',
              boxShadow: '0 8px 26px rgba(2, 132, 199, 0.42)',
            },
            boxShadow: '0 6px 20px rgba(2, 132, 199, 0.34)',
            zIndex: 1300,
          }}
        >
          {open ? <CloseIcon /> : <AussieLogoIcon size={30} />}
        </Fab>
      </Tooltip>
    </>
  );
};
