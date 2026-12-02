jest.mock("@monaco-editor/react", () => {
    return function MockEditor(props) {
        return (
            <div
                data-testid="editor"
                data-language={
                    props.language || props.defaultLanguage || "javascript"
                }
            />
        );
    };
});

jest.mock("framer-motion", () => ({
    motion: {
        div: ({ children, ...props }) => <div {...props}>{children}</div>,
    },
}));

jest.mock("../../services/socket", () => ({
    getSocket: () => null,
}));

jest.mock("../../services/api", () => ({
    interviewService: {
        getInterview: jest.fn(),
        joinInterviewById: jest.fn(),
        heartbeat: jest.fn(),
        leaveInterview: jest.fn(),
        submitInterviewQuestion: jest.fn(),
    },
    chatService: {
        sendMessage: jest.fn(),
    },
    integrityService: {
        logViolation: jest.fn(),
    },
}));

jest.mock("react-hot-toast", () => ({
    __esModule: true,
    default: {
        error: jest.fn(),
        success: jest.fn(),
        info: jest.fn(),
    },
}));

jest.mock("../../store/authStore", () => ({
    __esModule: true,
    default: () => ({
        user: {
            id: "u1",
            _id: "u1",
            role: "interviewer",
            firstName: "Test",
            lastName: "User",
        },
    }),
}));

const React = require("react");
const ReactDOM = require("react-dom/client");
const { act } = require("react-dom/test-utils");
const InterviewRoom = require("../InterviewRoom").default;
const { interviewService } = require("../../services/api");

describe("InterviewRoom code editor", () => {
    beforeEach(() => {
        jest.clearAllMocks();

        interviewService.getInterview.mockResolvedValue({
            data: {
                data: {
                    interview: {
                        title: "Java Interview",
                        currentState: "question_active",
                        candidates: [{ userId: { _id: "u1" } }],
                        questions: [
                            {
                                questionId: {
                                    _id: "q1",
                                    question: "Solve the problem",
                                },
                            },
                        ],
                        programmingLanguages: ["javascript", "python", "java"],
                    },
                },
            },
        });

        interviewService.joinInterviewById.mockResolvedValue({
            data: {
                data: {
                    session: {
                        _id: "s1",
                        workflowState: "question_active",
                        currentQuestionId: "q1",
                        endAt: new Date(Date.now() + 60000).toISOString(),
                    },
                },
            },
        });
    });

    it("syncs the Monaco language with the selected language", async () => {
        const container = document.createElement("div");
        document.body.appendChild(container);

        await act(async () => {
            ReactDOM.createRoot(container).render(
                <InterviewRoom interviewId="i1" />,
            );
        });

        await act(async () => {
            await Promise.resolve();
        });

        const select = container.querySelector("select");
        const editor = container.querySelector('[data-testid="editor"]');

        expect(select).not.toBeNull();
        expect(editor).not.toBeNull();
        expect(editor.getAttribute("data-language")).toBe("javascript");

        await act(async () => {
            select.value = "java";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });

        expect(
            container
                .querySelector('[data-testid="editor"]')
                .getAttribute("data-language"),
        ).toBe("java");

        container.remove();
    });
});
