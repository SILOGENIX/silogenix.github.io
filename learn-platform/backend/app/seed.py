"""Idempotent seed data for SILOGENIX V1 Education Platform.

Links out to verified existing https://silogenix.github.io/ resources without
duplicating or modifying the existing website.
"""

from sqlalchemy.orm import Session

from app.models import (
    Assessment,
    Course,
    Lesson,
    Module,
    PortfolioItem,
    Profile,
    Project,
    Question,
    ResourceLink,
    Roadmap,
    RoadmapStage,
    User,
)
from app.resource_registry import VERIFIED_SILOGENIX_RESOURCES
from app.security import hash_password


def _ensure_resource_links(db: Session) -> dict[str, ResourceLink]:
    by_url: dict[str, ResourceLink] = {}
    for entry in VERIFIED_SILOGENIX_RESOURCES:
        row = db.query(ResourceLink).filter(ResourceLink.external_url == entry["external_url"]).first()
        if not row:
            row = ResourceLink(**entry, published=True)
            db.add(row)
            db.flush()
        by_url[row.external_url] = row
    return by_url


def _rid(res_map: dict[str, ResourceLink], path: str) -> list[str]:
    url = f"https://silogenix.github.io/{path.lstrip('/')}"
    r = res_map.get(url)
    return [r.id] if r else []


def _ensure_demo_users(db: Session) -> None:
    demos = [
        ("admin@silogenix.local", "Admin@12345", "administrator", "SILOGENIX Admin", "principal", "SoC Architecture"),
        ("instructor@silogenix.local", "Teach@12345", "instructor", "VLSI Instructor", "advanced", "Design Verification"),
        ("student@silogenix.local", "Learn@12345", "student", "Learner Demo", "beginner", "RTL Design"),
    ]
    for email, pw, role, display, level, spec in demos:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(email=email, password_hash=hash_password(pw), role=role, is_active=True)
            db.add(user)
            db.flush()
            db.add(
                Profile(
                    user_id=user.id,
                    display_name=display,
                    experience_level=level,
                    specialization=spec,
                    bio=f"{role.title()} account seeded for local V1 verification.",
                    portfolio_public=(role == "instructor"),
                )
            )
            if role == "instructor":
                db.add(
                    PortfolioItem(
                        user_id=user.id,
                        title="Parameterizable AMBA APB Peripheral Reference",
                        description="Public sample portfolio entry demonstrating structured documentation links.",
                        item_type="project",
                        skills=["Verilog", "AMBA APB", "Lint", "Verification"],
                        visibility="public",
                        documentation_url="https://silogenix.github.io/basic-ips.html",
                        evidence_metadata={"verified_link": True, "stage": "Demonstrate"},
                    )
                )


def _ensure_courses(db: Session, res_map: dict[str, ResourceLink]) -> dict[str, Lesson]:
    courses_spec = [
        {
            "title": "Semiconductor Fundamentals",
            "slug": "semiconductor-fundamentals",
            "category": "Semiconductor Fundamentals",
            "difficulty": "beginner",
            "estimated_hours": 6,
            "description": "From silicon wafers and CMOS transistors to inverter switching, power, and chip manufacturing context.",
            "objectives": [
                "Explain NMOS and PMOS operation inside a CMOS inverter",
                "Interpret voltage transfer characteristics and noise margins",
                "Map how transistor choices affect dynamic and leakage power",
            ],
            "modules": [
                {
                    "title": "CMOS Foundations",
                    "lessons": [
                        {
                            "title": "MOSFETs and the CMOS Inverter",
                            "content": "Modern digital ASICs use complementary MOS (CMOS) pairs so static current is minimal in steady logic states. The PMOS pull-up network connects VDD when the input is low, while the NMOS pull-down network discharges the output node when the input is high.\n\nUse the linked Interactive Visual Engineering Labs on the main SILOGENIX site to inspect live VTC curves across supply voltages and sizing ratios.",
                            "diagram_ascii": "   VDD\n    |\n  [PMOS] <-- Vin\n    +---------> Vout\n  [NMOS] <-- Vin\n    |\n   GND",
                            "code_example": "// Behavioral CMOS inverter check\nmodule inv_gate(input logic a, output logic y);\n  assign y = ~a;\nendmodule",
                            "objectives": ["Trace pull-up vs pull-down conduction", "Identify switching threshold VM"],
                            "knowledge_check": [
                                {
                                    "question": "In a static CMOS inverter with Vin = 0, which transistor conducts strongly?",
                                    "options": ["PMOS only", "NMOS only", "Both equally", "Neither"],
                                    "correct_answer": "PMOS only",
                                    "explanation": "Vsg of the PMOS equals VDD while Vgs of the NMOS is 0, pulling Vout to VDD.",
                                }
                            ],
                            "resources": _rid(res_map, "labs.html") + _rid(res_map, "topics.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "Digital Electronics & Logic Design",
            "slug": "digital-electronics",
            "category": "Digital Electronics",
            "difficulty": "beginner",
            "estimated_hours": 8,
            "description": "Boolean algebra, combinational datapaths, flip-flops, FSMs, and timing-aware synchronous design.",
            "objectives": [
                "Simplify Boolean logic and avoid unintended latches",
                "Distinguish Mealy and Moore finite state machines",
                "Simulate combinational and sequential blocks interactively",
            ],
            "modules": [
                {
                    "title": "Combinational & Sequential Building Blocks",
                    "lessons": [
                        {
                            "title": "Flip-Flops, Setup/Hold Windows & FSM Basics",
                            "content": "Synchronous digital systems sample data at clock edges using edge-triggered flip-flops. Setup time (Tsu) requires data to stabilize before the active edge, and hold time (Th) requires data to stay stable after it.\n\nPractice wiring IEEE gates and D/JK/T flip-flops live in the existing Logic Gate & Flip-Flop Simulator.",
                            "diagram_ascii": "D  ----[=== stable ===]----\n       |<--Tsu-->|<--Th-->|\nCLK ___|^^^^^^^^^^^^^^^^^^|___",
                            "code_example": "always_ff @(posedge clk or negedge rst_n) begin\n  if (!rst_n) q <= 1'b0;\n  else        q <= d;\nend",
                            "objectives": ["Build edge-triggered storage", "Prevent metastability inside setup/hold windows"],
                            "knowledge_check": [
                                {
                                    "question": "Which constraint protects against new data arriving too early after the launching clock edge?",
                                    "options": ["Setup time", "Hold time", "Clock gating", "Fanout limit"],
                                    "correct_answer": "Hold time",
                                    "explanation": "Hold checks verify the shortest path does not corrupt the previous cycle's captured data.",
                                }
                            ],
                            "resources": _rid(res_map, "logic-play.html") + _rid(res_map, "timing.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "Computer Architecture Essentials",
            "slug": "computer-architecture",
            "category": "Computer Architecture",
            "difficulty": "intermediate",
            "estimated_hours": 10,
            "description": "Instruction sets, pipelining, hazards, forwarding, caches, and memory hierarchy for RTL designers.",
            "objectives": [
                "Analyze 5-stage pipeline data and control hazards",
                "Design forwarding paths and stall logic",
                "Relate ISA decisions to critical path timing",
            ],
            "modules": [
                {
                    "title": "Pipelining & Hazard Control",
                    "lessons": [
                        {
                            "title": "5-Stage Pipeline Forwarding & Load-Use Stalls",
                            "content": "Classic IF-ID-EX-MEM-WB pipelines increase throughput by overlapping instructions. Data hazards occur when an instruction consumes a register still being computed in EX/MEM/WB. Forwarding bypasses solve ALU-to-ALU hazards without bubbles, while load-use hazards require one stall cycle.\n\nExplore forwarding visually using the existing Visual Engineering Labs.",
                            "diagram_ascii": "[IF] -> [ID] -> [EX] -> [MEM] -> [WB]\n                  ^       |        |\n                  +-------+--------+  (forwarding paths)",
                            "code_example": "assign fwd_a_ex = (ex_mem_reg_we && ex_mem_rd != 0 && ex_mem_rd == id_ex_rs1);",
                            "objectives": ["Distinguish forwarding vs stalling", "Identify load-use hazard conditions"],
                            "knowledge_check": [
                                {
                                    "question": "Which hazard still needs a 1-cycle bubble in a classic 5-stage pipeline even with full forwarding?",
                                    "options": ["EX-to-EX ALU", "MEM-to-EX ALU", "Load-use hazard", "WB-to-ID writeback"],
                                    "correct_answer": "Load-use hazard",
                                    "explanation": "Load data is only available after the MEM stage, one cycle too late for the immediately following EX stage.",
                                }
                            ],
                            "resources": _rid(res_map, "labs.html") + _rid(res_map, "projects.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "Verilog & SystemVerilog Foundations",
            "slug": "verilog-systemverilog",
            "category": "Verilog and SystemVerilog",
            "difficulty": "beginner",
            "estimated_hours": 10,
            "description": "Synthesizable RTL coding practices, blocking vs non-blocking rules, generate blocks, and SystemVerilog types.",
            "objectives": [
                "Use always_comb and always_ff safely without race conditions",
                "Write parameterized synthesizable RTL modules",
                "Validate modules in the Verilog RTL Workbench and Challenges",
            ],
            "modules": [
                {
                    "title": "Synthesizable Coding Discipline",
                    "lessons": [
                        {
                            "title": "Blocking (=) vs Non-Blocking (<=) Assignments",
                            "content": "Use non-blocking assignments (<=) for clocked sequential logic so all flip-flops sample pre-edge values simultaneously. Use blocking assignments (=) for combinational logic inside always_comb with complete default assignments to prevent unintended latches.\n\nExperiment directly in the existing Verilog RTL Workbench and verify rules with RTL Lint.",
                            "diagram_ascii": "Sequential (always_ff)  -> use <=\nCombinational (always_comb) -> use = + defaults",
                            "code_example": "always_comb begin\n  y = 1'b0; // default avoids latch\n  if (sel) y = a;\nend",
                            "objectives": ["Prevent simulation/synthesis mismatch", "Eliminate inferred latches"],
                            "knowledge_check": [
                                {
                                    "question": "Which assignment operator should be used for sequential flip-flops in SystemVerilog?",
                                    "options": ["=", "<=", "==", ":="],
                                    "correct_answer": "<=",
                                    "explanation": "Non-blocking assignments schedule updates in the NBA region, avoiding race conditions between flops.",
                                }
                            ],
                            "resources": _rid(res_map, "verilog-play.html") + _rid(res_map, "lint.html") + _rid(res_map, "challenges.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "Production RTL Design & CDC",
            "slug": "rtl-design",
            "category": "RTL Design",
            "difficulty": "intermediate",
            "estimated_hours": 14,
            "description": "Microarchitecture, FIFOs, arbiters, Clock/Reset Domain Crossings, lint cleanliness, and silicon debug.",
            "objectives": [
                "Architect clean ready/valid pipelines and FIFO structures",
                "Select safe CDC synchronizers for single-bit and multi-bit crossings",
                "Triage real-world RTL bugs systematically",
            ],
            "modules": [
                {
                    "title": "Clock Domain Crossing & Robustness",
                    "lessons": [
                        {
                            "title": "Selecting the Right CDC Synchronizer",
                            "content": "Never pass unsynchronized signals across asynchronous clock domains. Use a 2-FF synchronizer for slow single-bit level signals, a toggle/pulse synchronizer for fast-to-slow pulses, a mux-hold handshake for quasi-static multi-bit buses, and a Gray-code Async FIFO for streaming data.\n\nInspect animated topologies inside the existing CDC & RDC Studio and debug real failure cases in Silicon Debug Arena.",
                            "diagram_ascii": "clk_a [FF] ---> [FF1] ---> [FF2] ---> clk_b\n                  |<-- ASYNC_REG -->| ",
                            "code_example": "always_ff @(posedge clk_b or negedge rst_b_n) begin\n  if (!rst_b_n) {sync_q, meta_q} <= 2'b00;\n  else          {sync_q, meta_q} <= {meta_q, sig_a};\nend",
                            "objectives": ["Choose proper CDC structures", "Avoid multi-bit bus skew hazards"],
                            "knowledge_check": [
                                {
                                    "question": "Why are Gray-coded pointers used in an asynchronous FIFO?",
                                    "options": [
                                        "They reduce SRAM area by 50%",
                                        "Only 1 bit toggles per increment, preventing multi-bit skew errors",
                                        "They eliminate the need for synchronizers",
                                        "They double the write bandwidth",
                                    ],
                                    "correct_answer": "Only 1 bit toggles per increment, preventing multi-bit skew errors",
                                    "explanation": "Single-bit transitions mean a synchronized sample resolves to either the old or new pointer value, never an invalid mid-state.",
                                }
                            ],
                            "resources": _rid(res_map, "cdc.html") + _rid(res_map, "debug-arena.html") + _rid(res_map, "block-diagram.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "Design Verification with SV & UVM",
            "slug": "design-verification",
            "category": "Design Verification",
            "difficulty": "intermediate",
            "estimated_hours": 14,
            "description": "Self-checking testbenches, SystemVerilog assertions, constrained random verification, functional coverage, and UVM.",
            "objectives": [
                "Separate stimulus generation, monitoring, and checking",
                "Write concurrent SVA protocol properties",
                "Interpret VCD waveforms to isolate RTL defects",
            ],
            "modules": [
                {
                    "title": "Assertions & Coverage-Driven DV",
                    "lessons": [
                        {
                            "title": "SystemVerilog Assertions (SVA) & Ready/Valid Checks",
                            "content": "Assertions encode design intent directly beside protocol interfaces. A classic AXI/ready-valid invariant guarantees that once VALID is asserted while READY is low, VALID and payload signals must hold constant until the handshake completes.\n\nPair this lesson with the Verification Hub and VCD Waveform Debugging Studio on silogenix.github.io.",
                            "diagram_ascii": "VALID: ____|^^^^^^^^|____\nREADY: ________|^^^^|____\nHOLD:       (payload stable)",
                            "code_example": "property p_valid_hold;\n  @(posedge clk) disable iff (!rst_n)\n  (valid && !ready) |=> (valid && $stable(data));\nendproperty\nassert property (p_valid_hold);",
                            "objectives": ["Write concurrent SVA properties", "Use $stable to guard handshake stability"],
                            "knowledge_check": [
                                {
                                    "question": "In SVA, what does the non-overlapping implication operator |=> check?",
                                    "options": [
                                        "Consequent must hold in the same cycle",
                                        "Consequent must hold starting on the next clock cycle",
                                        "Antecedent is ignored",
                                        "Property executes only during reset",
                                    ],
                                    "correct_answer": "Consequent must hold starting on the next clock cycle",
                                    "explanation": "|=> evaluates the consequent one clock edge after the antecedent matches.",
                                }
                            ],
                            "resources": _rid(res_map, "verification.html") + _rid(res_map, "vcd-viewer.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "ASIC Design Flow: RTL to GDSII",
            "slug": "asic-design-flow",
            "category": "ASIC Design Flow",
            "difficulty": "intermediate",
            "estimated_hours": 10,
            "description": "End-to-end chip implementation from specification, lint, synthesis, DFT, and low power to signoff.",
            "objectives": [
                "Describe inputs and outputs of synthesis and signoff stages",
                "Explain dynamic vs static power levers including clock gating and UPF",
                "Interpret sample lint, synthesis, STA, and CDC reports",
            ],
            "modules": [
                {
                    "title": "Front-End Implementation & Low Power",
                    "lessons": [
                        {
                            "title": "Synthesis, SDC Constraints & UPF Power Intent",
                            "content": "Logic synthesis maps RTL into a target standard-cell netlist constrained by SDC files (create_clock, set_input_delay, set_output_delay, false paths). Low-power flows pair synthesis with UPF intent describing power domains, isolation cells, level shifters, and retention registers.\n\nExplore the existing 16-Stage ASIC Design Flow, Synthesis Visualizer, Power Studio, and Report Analyzer.",
                            "diagram_ascii": "RTL + SDC + Lib + UPF --> [Synthesis] --> Gate Netlist --> [PnR / Signoff]",
                            "code_example": "create_clock -name core_clk -period 5.0 [get_ports clk]\nset_clock_uncertainty 0.15 [get_clocks core_clk]",
                            "objectives": ["Connect SDC constraints to synthesis goals", "Differentiate dynamic vs leakage power"],
                            "knowledge_check": [
                                {
                                    "question": "Which equation models dynamic switching power in CMOS?",
                                    "options": [
                                        "P = I_leak * VDD",
                                        "P = alpha * C * VDD^2 * f",
                                        "P = R * I^2",
                                        "P = V * f / C",
                                    ],
                                    "correct_answer": "P = alpha * C * VDD^2 * f",
                                    "explanation": "Dynamic power scales quadratically with supply voltage VDD and linearly with activity, capacitance, and frequency.",
                                }
                            ],
                            "resources": _rid(res_map, "asic-flow.html") + _rid(res_map, "synthesis.html") + _rid(res_map, "power.html") + _rid(res_map, "report-analyzer.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "Physical Design & Timing Closure",
            "slug": "physical-design",
            "category": "Physical Design",
            "difficulty": "advanced",
            "estimated_hours": 12,
            "description": "Floorplanning, placement, CTS, routing, STA setup/hold slack closure, and signoff fundamentals.",
            "objectives": [
                "Compute setup and hold slack from path delays and skew",
                "Apply ECO techniques such as VT swapping and buffering",
                "Understand DRC/LVS and IR-drop signoff checks",
            ],
            "modules": [
                {
                    "title": "STA Slack Math & Closure",
                    "lessons": [
                        {
                            "title": "Setup vs Hold Closure Equations",
                            "content": "Setup slack = T_clk + T_skew - T_cq - T_comb_max - T_su - T_uncert. Hold slack = T_cq + T_comb_min - T_skew - T_h - T_uncert. Setup violations scale down with slower frequency, whereas hold violations are frequency-independent and fatal on silicon.\n\nUse the existing Timing (STA) Studio calculator to run interactive corner scenarios.",
                            "diagram_ascii": "Launch FF --(T_cq)--> [Comb Logic] --(T_comb)--> Capture FF\n   |------------------- T_clk + T_skew ------------------>|",
                            "code_example": "# Common ECO fixes (conceptual Tcl)\n# Setup fix: upsize cell or swap HVT -> LVT\n# Hold fix:  insert delay buffer on short path",
                            "objectives": ["Compute setup/hold slack accurately", "Choose non-conflicting ECO fixes"],
                            "knowledge_check": [
                                {
                                    "question": "Lowering the clock frequency fixes which type of violation?",
                                    "options": ["Hold violation", "Setup violation", "Antenna violation", "LVS mismatch"],
                                    "correct_answer": "Setup violation",
                                    "explanation": "Increasing T_clk gives slow paths more time to arrive before the next edge; hold checks occur on the same edge.",
                                }
                            ],
                            "resources": _rid(res_map, "timing.html") + _rid(res_map, "asic-flow.html"),
                        }
                    ],
                }
            ],
        },
        {
            "title": "AMBA Protocols Mastery (APB, AHB, AXI4)",
            "slug": "amba-protocols",
            "category": "AMBA Protocols",
            "difficulty": "intermediate",
            "estimated_hours": 10,
            "description": "SoC interconnect protocols from low-power APB peripherals to pipelined AHB and high-throughput AXI4.",
            "objectives": [
                "Trace APB SETUP/ACCESS phases and wait states",
                "Compare AHB address/data pipelining against AXI4 5-channel decoupling",
                "Handle AXI4 4KB boundary and outstanding transactions",
            ],
            "modules": [
                {
                    "title": "AMBA Bus Architecture",
                    "lessons": [
                        {
                            "title": "AXI4 Five Independent Channels & Handshakes",
                            "content": "AXI4 decouples reads and writes into five independent channels: AW, W, B, AR, and R. Each channel uses a two-way VALID/READY handshake. Multiple outstanding transactions, burst transfers, and out-of-order responses enable high SoC memory bandwidth.\n\nStep through live protocol timelines using the existing AMBA Protocols & Architecture Studio.",
                            "diagram_ascii": "Manager  --[AW: addr/ctrl]-->  Subordinate\nManager  --[W:  data/strb]-->  Subordinate\nManager  <-[B:  write resp]--  Subordinate\nManager  --[AR: read addr]-->  Subordinate\nManager  <-[R:  read data]---  Subordinate",
                            "code_example": "wire aw_fire = awvalid && awready;\nwire w_fire  = wvalid  && wready;",
                            "objectives": ["Identify all 5 AXI4 channels", "Apply deadlock-free VALID/READY rules"],
                            "knowledge_check": [
                                {
                                    "question": "In AXI4, may VALID depend on READY being asserted first?",
                                    "options": ["Yes, always", "No, VALID must not wait for READY", "Only on the B channel", "Only for narrow bursts"],
                                    "correct_answer": "No, VALID must not wait for READY",
                                    "explanation": "Requiring READY before asserting VALID risks circular deadlock; READY may wait for VALID, never the reverse.",
                                }
                            ],
                            "resources": _rid(res_map, "protocols.html") + _rid(res_map, "basic-ips.html"),
                        }
                    ],
                }
            ],
        },
    ]

    lessons_by_title: dict[str, Lesson] = {}
    for c_spec in courses_spec:
        course = db.query(Course).filter(Course.slug == c_spec["slug"]).first()
        if not course:
            course = Course(
                title=c_spec["title"],
                slug=c_spec["slug"],
                description=c_spec["description"],
                category=c_spec["category"],
                difficulty=c_spec["difficulty"],
                objectives=c_spec["objectives"],
                estimated_hours=c_spec["estimated_hours"],
                published=True,
            )
            db.add(course)
            db.flush()

        for m_idx, m_spec in enumerate(c_spec["modules"], start=1):
            mod = db.query(Module).filter(Module.course_id == course.id, Module.sequence == m_idx).first()
            if not mod:
                mod = Module(course_id=course.id, title=m_spec["title"], sequence=m_idx)
                db.add(mod)
                db.flush()

            for l_idx, l_spec in enumerate(m_spec["lessons"], start=1):
                lesson = db.query(Lesson).filter(Lesson.module_id == mod.id, Lesson.sequence == l_idx).first()
                if not lesson:
                    lesson = Lesson(
                        module_id=mod.id,
                        title=l_spec["title"],
                        content=l_spec["content"],
                        diagram_ascii=l_spec.get("diagram_ascii", ""),
                        code_example=l_spec.get("code_example", ""),
                        image_url="",
                        objectives=l_spec.get("objectives", []),
                        knowledge_check=l_spec.get("knowledge_check", []),
                        related_resource_ids=l_spec.get("resources", []),
                        sequence=l_idx,
                        published=True,
                    )
                    db.add(lesson)
                    db.flush()
                lessons_by_title[lesson.title] = lesson
    return lessons_by_title


def _ensure_roadmaps(db: Session, res_map: dict[str, ResourceLink], lessons_by_title: dict[str, Lesson]) -> None:
    def lid(name: str) -> list[str]:
        row = lessons_by_title.get(name)
        return [row.id] if row else []

    roadmaps_spec = [
        {
            "title": "Student Roadmap (Foundations to Interview)",
            "audience": "Engineering Students & Freshers",
            "specialization": "Digital & RTL",
            "description": "Guided pathway from digital fundamentals and Verilog to verification basics, practical projects, and interview readiness.",
            "stages": [
                ("Digital Fundamentals", "Master gates, Boolean simplification, flip-flops, and timing windows.", [], lid("Flip-Flops, Setup/Hold Windows & FSM Basics"), _rid(res_map, "logic-play.html"), "Build and simulate a 4-bit synchronous counter with reset."),
                ("Verilog Foundations", "Write clean synthesizable combinational and sequential RTL.", ["Digital Fundamentals"], lid("Blocking (=) vs Non-Blocking (<=) Assignments"), _rid(res_map, "verilog-play.html"), "Implement an ALU with carry/zero flags and verify zero lint warnings."),
                ("RTL Design", "Structure clean datapaths, FSMs, and CDC awareness.", ["Verilog Foundations"], lid("Selecting the Right CDC Synchronizer"), _rid(res_map, "lint.html") + _rid(res_map, "cdc.html"), "Design a parameterized synchronous FIFO and lint-check the RTL."),
                ("Verification Basics", "Build self-checking testbenches and interpret VCD waveforms.", ["RTL Design"], lid("SystemVerilog Assertions (SVA) & Ready/Valid Checks"), _rid(res_map, "verification.html") + _rid(res_map, "vcd-viewer.html"), "Write assertions checking FIFO overflow/underflow invariants."),
                ("Practical Projects", "Complete end-to-end milestone projects and document results.", ["Verification Basics"], [], _rid(res_map, "projects.html") + _rid(res_map, "basic-ips.html"), "Complete the UART Controller or APB Peripheral project spec."),
                ("Interview Preparation", "Practice core Q&As and debug scenarios under time pressure.", ["Practical Projects"], [], _rid(res_map, "interview.html") + _rid(res_map, "debug-arena.html"), "Complete 3 debug cases and score >=80% on the Digital & Verilog quizzes."),
            ],
        },
        {
            "title": "RTL Engineer Roadmap",
            "audience": "RTL Design Engineers",
            "specialization": "RTL Design",
            "description": "Advance from clean RTL coding to microarchitecture, FIFOs/arbiters, AMBA fabrics, timing, and optimization.",
            "stages": [
                ("Advanced RTL", "Eliminate subtle simulation/synthesis mismatches and CDC/RDC bugs.", [], lid("Blocking (=) vs Non-Blocking (<=) Assignments"), _rid(res_map, "lint.html") + _rid(res_map, "debug-arena.html"), "Resolve 5 RTL cases in the Silicon Debug Arena."),
                ("Microarchitecture", "Design pipelines, forwarding, and backpressured datapaths.", ["Advanced RTL"], lid("5-Stage Pipeline Forwarding & Load-Use Stalls"), _rid(res_map, "block-diagram.html") + _rid(res_map, "labs.html"), "Draft a block diagram with explicit clock domains and interfaces."),
                ("FIFO and Arbiters", "Architect sync/async FIFOs and round-robin arbiters.", ["Microarchitecture"], lid("Selecting the Right CDC Synchronizer"), _rid(res_map, "cdc.html") + _rid(res_map, "basic-ips.html"), "Specify full/empty Gray-pointer sizing for a depth-16 async FIFO."),
                ("AMBA Protocols", "Build APB/AHB/AXI4 compliant interfaces and bridges.", ["FIFO and Arbiters"], lid("AXI4 Five Independent Channels & Handshakes"), _rid(res_map, "protocols.html"), "Trace a 4-beat AXI4 burst respecting 4KB boundary rules."),
                ("Timing Fundamentals", "Design RTL with setup/hold and pipeline retiming awareness.", ["AMBA Protocols"], lid("Setup vs Hold Closure Equations"), _rid(res_map, "timing.html"), "Break a long combinational critical path with registered stages."),
                ("Design Optimization", "Balance area, timing, and dynamic/static power.", ["Timing Fundamentals"], lid("Synthesis, SDC Constraints & UPF Power Intent"), _rid(res_map, "synthesis.html") + _rid(res_map, "power.html"), "Document clock-gating opportunities across a multi-block SoC."),
            ],
        },
        {
            "title": "Verification Engineer Roadmap",
            "audience": "Design Verification Engineers",
            "specialization": "Design Verification",
            "description": "Progress across SystemVerilog, reusable testbenches, SVA, functional coverage, CRV, and UVM.",
            "stages": [
                ("SystemVerilog", "Master data types, OOP, interfaces, and clocking blocks.", [], lid("Blocking (=) vs Non-Blocking (<=) Assignments"), _rid(res_map, "verilog-play.html"), "Author an interface with modports and clocking blocks."),
                ("Testbench Architecture", "Separate drivers, monitors, scoreboards, and reference models.", ["SystemVerilog"], [], _rid(res_map, "verification.html"), "Sketch a layered self-checking TB for a Sync FIFO."),
                ("Assertions", "Encode protocol invariants with concurrent SVA.", ["Testbench Architecture"], lid("SystemVerilog Assertions (SVA) & Ready/Valid Checks"), _rid(res_map, "verification.html"), "Write 5 SVA checks for APB SETUP/ACCESS protocol legality."),
                ("Functional Coverage", "Define covergroups, crosses, and closure plans.", ["Assertions"], [], _rid(res_map, "vcd-viewer.html"), "Map corner cases for FIFO wrap-around and simultaneous R/W."),
                ("Constrained Random Verification", "Build constraints, distributions, and corner-case biasing.", ["Functional Coverage"], [], _rid(res_map, "challenges.html"), "Write weighted constraints for burst lengths and idle gaps."),
                ("UVM", "Scale testbenches using agents, sequences, RAL, and TLM.", ["Constrained Random Verification"], [], _rid(res_map, "verification.html"), "Map an APB agent hierarchy with sequencer, driver, and monitor."),
            ],
        },
        {
            "title": "Physical Design Roadmap",
            "audience": "Physical Design Engineers",
            "specialization": "Physical Design",
            "description": "Cover synthesis, STA, floorplanning, placement, CTS, routing, and signoff timing closure.",
            "stages": [
                ("Synthesis", "Understand RTL-to-gate mapping, SDCs, and library views.", [], lid("Synthesis, SDC Constraints & UPF Power Intent"), _rid(res_map, "synthesis.html"), "Review sample SDC constraints and synthesis QoR reports."),
                ("STA", "Master setup/hold slack math, corners, and clock uncertainty.", ["Synthesis"], lid("Setup vs Hold Closure Equations"), _rid(res_map, "timing.html"), "Calculate slack across fast and slow PVT corners."),
                ("Floorplanning", "Plan aspect ratio, macro placement, power grid, and IO.", ["STA"], [], _rid(res_map, "asic-flow.html"), "Document macro halo and channel planning guidelines."),
                ("Placement", "Manage congestion, cell density, and timing-driven placement.", ["Floorplanning"], [], _rid(res_map, "asic-flow.html"), "Compare congestion hotspots and fix strategies."),
                ("CTS", "Balance insertion delay, skew, transition, and clock power.", ["Placement"], [], _rid(res_map, "timing.html") + _rid(res_map, "power.html"), "Draft clock skew vs useful skew trade-off notes."),
                ("Routing", "Avoid DRC shorts, vias bottlenecks, crosstalk, and antenna.", ["CTS"], [], _rid(res_map, "asic-flow.html"), "Summarize shielding and NDR rules for high-speed clocks."),
                ("Timing Closure", "Apply VT swap, buffering, cloning, and ECO signoff checks.", ["Routing"], lid("Setup vs Hold Closure Equations"), _rid(res_map, "report-analyzer.html"), "Analyze a sample STA report and propose 3 ECO fixes."),
            ],
        },
    ]

    for rm_spec in roadmaps_spec:
        rm = db.query(Roadmap).filter(Roadmap.title == rm_spec["title"]).first()
        if not rm:
            rm = Roadmap(
                title=rm_spec["title"],
                audience=rm_spec["audience"],
                specialization=rm_spec["specialization"],
                description=rm_spec["description"],
                published=True,
            )
            db.add(rm)
            db.flush()
        for seq, (st_title, st_desc, prereqs, rec_lessons, res_ids, assignment) in enumerate(rm_spec["stages"], start=1):
            st = db.query(RoadmapStage).filter(RoadmapStage.roadmap_id == rm.id, RoadmapStage.sequence == seq).first()
            if not st:
                db.add(
                    RoadmapStage(
                        roadmap_id=rm.id,
                        title=st_title,
                        description=st_desc,
                        sequence=seq,
                        prerequisites=prereqs,
                        recommended_lessons=rec_lessons,
                        linked_resource_ids=res_ids,
                        practical_assignment=assignment,
                    )
                )


def _ensure_projects(db: Session, res_map: dict[str, ResourceLink], lessons_by_title: dict[str, Lesson]) -> None:
    def first_res(path: str) -> str | None:
        ids = _rid(res_map, path)
        return ids[0] if ids else None

    projects_spec = [
        ("ALU Design", "Design a parameterized N-bit Arithmetic Logic Unit with status flags (Z, N, C, V).", "beginner", ["Digital Electronics"], ["Implement arithmetic/logic ops", "Verify overflow and carry edge cases"], "Single-cycle combinational datapath with optional registered output stage.", ["Spec & opcode map", "RTL implementation", "Exhaustive testbench", "Lint & timing check"], first_res("verilog-play.html")),
        ("Synchronous FIFO", "Build a single-clock parameterized FIFO with full, empty, almost-full/empty, and count flags.", "beginner", ["Verilog", "Counters"], ["Manage read/write pointers with wrap bit", "Handle simultaneous read and write cleanly"], "Circular buffer SRAM array with binary pointer comparison.", ["Pointer architecture", "RTL design", "Boundary verification", "Portfolio documentation"], first_res("basic-ips.html")),
        ("Asynchronous FIFO", "Implement a dual-clock CDC-safe FIFO using Gray-coded pointers and 2-FF synchronizers.", "intermediate", ["Synchronous FIFO", "CDC"], ["Prevent metastability across domains", "Compute full/empty safely in each domain"], "Dual-port memory bridged by Gray pointer encoders and 2-FF sync stages.", ["Clock-domain spec", "Gray-code RTL", "CDC verification", "Corner-case TB"], first_res("cdc.html")),
        ("UART Controller", "Create a full-duplex UART transmitter/receiver with programmable baud divisor and framing checks.", "beginner", ["FSM Design", "Counters"], ["Implement start/data/parity/stop framing", "Oversample RX safely"], "Baud tick generator driving separate TX and RX finite state machines.", ["Baud & frame spec", "TX RTL", "RX oversampling", "Loopback verification"], first_res("basic-ips.html")),
        ("SPI Controller", "Build an SPI master/slave supporting CPOL/CPHA modes and programmable clock divider.", "intermediate", ["FSM Design", "Shift Registers"], ["Support all 4 SPI clock modes", "Manage chip-select timing"], "Shift-register datapath controlled by clock-phase/polarity state machine.", ["Mode matrix", "RTL design", "Multi-mode TB", "Waveform verification"], first_res("basic-ips.html")),
        ("APB Peripheral", "Design an AMBA APB slave register bank with PREADY wait states and PSLVERR handling.", "intermediate", ["AMBA Basics", "Register Maps"], ["Decode SETUP and ACCESS phases", "Support read/write registers and error responses"], "APB bus interface connected to memory-mapped control/status registers.", ["Register map", "APB slave RTL", "SVA protocol checks", "Integration doc"], first_res("protocols.html")),
        ("AXI4-Lite Subsystem", "Architect an AXI4-Lite slave with independent AW/W/B/AR/R handshakes and register decoder.", "intermediate", ["APB Peripheral", "Ready/Valid"], ["Handle decoupled write address/data arrival", "Preserve VALID/READY rules"], "Five-channel handshake controller feeding an internal CSR interconnect.", ["Channel FSMs", "Address decoding", "Protocol assertions", "Throughput notes"], first_res("protocols.html")),
        ("DMA Controller", "Design a descriptor-based memory-to-memory DMA engine with burst control and interrupt status.", "advanced", ["AXI4-Lite", "FIFOs", "Arbitration"], ["Coordinate read/write burst channels", "Generate completion interrupts"], "CSR config block, address generator, internal burst FIFO, and bus master interface.", ["Descriptor spec", "Datapath & FIFO", "Interrupt logic", "End-to-end verification"], first_res("projects.html")),
        ("RISC-V Processor", "Implement a pipelined RV32I-subset educational processor with hazard detection and forwarding.", "advanced", ["Computer Architecture", "ALU Design"], ["Decode core RV32I instructions", "Handle data and branch hazards"], "Classic 5-stage IF-ID-EX-MEM-WB pipeline with register file and forwarding unit.", ["ISA subset spec", "Datapath stages", "Hazard/forwarding unit", "Program validation"], first_res("projects.html")),
        ("Memory Controller", "Model a simplified SRAM/DRAM-style memory controller with scheduling, arbitration, and refresh timing.", "advanced", ["AMBA Protocols", "Arbitration", "STA"], ["Schedule read/write commands respecting timing windows", "Arbitrate multi-port requests"], "Request queue, arbiter, timing-constraint FSM, and memory bus interface.", ["Timing parameters", "Arbiter & queue", "Controller FSM", "Verification summary"], first_res("projects.html")),
    ]

    for title, desc, diff, prereqs, objs, arch, stages, rel_res in projects_spec:
        if not db.query(Project).filter(Project.title == title).first():
            db.add(
                Project(
                    title=title,
                    description=desc,
                    difficulty=diff,
                    prerequisites=prereqs,
                    learning_objectives=objs,
                    architecture_overview=arch,
                    stages=stages,
                    related_resource_id=rel_res,
                    related_lesson_ids=[],
                    published=True,
                )
            )


def _ensure_assessments(db: Session) -> None:
    specs = [
        {
            "title": "Digital Electronics Core Quiz",
            "category": "Digital Electronics",
            "difficulty": "beginner",
            "time_limit_min": 12,
            "passing_score": 70,
            "description": "Boolean logic, flip-flops, FSMs, and synchronous timing basics.",
            "questions": [
                ("Which gate outputs 1 only when its two inputs differ?", "mcq", ["AND", "OR", "XOR", "XNOR"], "XOR", "XOR evaluates high when inputs have odd parity (differ).", "beginner"),
                ("How many flip-flops are minimally required for a 5-state FSM encoded in binary?", "mcq", ["2", "3", "4", "5"], "3", "ceil(log2(5)) = 3 flip-flops can encode up to 8 states.", "beginner"),
                ("A Mealy machine's outputs depend on:", "mcq", ["Current state only", "Current state and current inputs", "Next clock only", "Reset polarity only"], "Current state and current inputs", "Mealy outputs react immediately to input transitions as well as state.", "beginner"),
            ],
        },
        {
            "title": "Verilog RTL Coding Check",
            "category": "Verilog",
            "difficulty": "beginner",
            "time_limit_min": 15,
            "passing_score": 70,
            "description": "Synthesizable Verilog rules, latches, and non-blocking assignments.",
            "questions": [
                ("What hardware does an incomplete if-statement inside always_comb typically infer?", "mcq", ["Flip-flop", "Latch", "Block RAM", "PLL"], "Latch", "Missing branch assignments preserve the previous value, creating a level-sensitive latch.", "beginner"),
                ("Code reading:\nalways_ff @(posedge clk) begin\n  a <= b;\n  b <= a;\nend\nIf a=1, b=0 before the edge, what are (a, b) after?", "code_reading", ["(0, 1)", "(0, 0)", "(1, 1)", "Race condition"], "(0, 1)", "Non-blocking assignments sample old RHS values simultaneously, implementing a clean swap.", "intermediate"),
                ("Which operator performs exact 4-state equality including X and Z?", "mcq", ["==", "!=", "===", "&&"], "===", "Case equality (===) compares 0, 1, X, and Z literally in simulation.", "beginner"),
            ],
        },
        {
            "title": "SystemVerilog Fundamentals",
            "category": "SystemVerilog",
            "difficulty": "intermediate",
            "time_limit_min": 15,
            "passing_score": 70,
            "description": "Data types, interfaces, assertions, and constrained randomization.",
            "questions": [
                ("What advantage does the `logic` type offer over `reg` and `wire`?", "mcq", ["Multi-driver resolution", "Single unified type for single-driver procedural and continuous assigns", "Automatic CDC sync", "Faster gate delay"], "Single unified type for single-driver procedural and continuous assigns", "`logic` removes the confusing reg vs wire distinction for single-driver signals.", "beginner"),
                ("Output prediction:\nbit [3:0] x = 4'b1111;\n$display(\"%0d\", x + 1'b1);\nWhat is printed when assigned back to `bit [3:0] y = x + 1'b1;` and displaying y?", "output_prediction", ["16", "0", "15", "X"], "0", "4-bit unsigned arithmetic wraps modulo 16, so 15 + 1 becomes 0.", "intermediate"),
                ("Why should you prefer `always_ff` over plain `always @(posedge clk)`?", "mcq", ["Simulates 10x faster", "Expresses sequential intent so tools flag non-flop logic or multiple drivers", "Synthesizes to smaller area automatically", "Supports asynchronous combinational loops"], "Expresses sequential intent so tools flag non-flop logic or multiple drivers", "`always_ff` enforces stricter compile/lint checks matching designer intent.", "intermediate"),
            ],
        },
        {
            "title": "RTL Design & CDC Scenario Quiz",
            "category": "RTL Design",
            "difficulty": "intermediate",
            "time_limit_min": 15,
            "passing_score": 70,
            "description": "FIFO sizing, reset synchronization, and CDC topologies.",
            "questions": [
                ("Scenario: A 400 MHz single-cycle pulse must be safely detected in a 50 MHz domain. Which synchronizer works reliably?", "scenario", ["Direct 2-FF sync", "Toggle synchronizer (T-FF + 2-FF + edge detect)", "Combinational wire", "Clock mux"], "Toggle synchronizer (T-FF + 2-FF + edge detect)", "A fast single-cycle pulse can be missed between slow edges unless converted into a level toggle first.", "intermediate"),
                ("How do you safely de-assert an active-low asynchronous reset to prevent recovery/removal violations?", "mcq", ["Feed raw reset directly to flops", "Use an async-assert, sync-deassert reset synchronizer per clock domain", "Invert the clock", "Use combinational gating"], "Use an async-assert, sync-deassert reset synchronizer per clock domain", "A 2-FF reset bridge aligns release to the destination clock edge.", "intermediate"),
                ("In a synchronous FIFO with depth 8 (2^3), how many bits are needed in the read/write pointers to distinguish full vs empty directly?", "mcq", ["3 bits", "4 bits (extra MSB wrap bit)", "2 bits", "8 bits"], "4 bits (extra MSB wrap bit)", "An extra wrap bit distinguishes empty (pointers identical) from full (MSBs differ, lower bits match).", "intermediate"),
            ],
        },
        {
            "title": "Verification & SVA Check",
            "category": "Verification",
            "difficulty": "intermediate",
            "time_limit_min": 15,
            "passing_score": 70,
            "description": "Testbench architecture, coverage, and SystemVerilog assertions.",
            "questions": [
                ("What is the difference between code coverage and functional coverage?", "mcq", ["They are identical", "Code coverage measures RTL exercised; functional coverage measures spec scenarios hit", "Functional coverage only checks syntax", "Code coverage replaces scoreboards"], "Code coverage measures RTL exercised; functional coverage measures spec scenarios hit", "100% line coverage can still miss unimplemented or untested spec behaviors.", "intermediate"),
                ("Which SVA operator enforces same-cycle implication?", "mcq", ["|=>", "|->", "##1", "&&"], "|->", "Overlapping implication |-> evaluates the consequent on the same clock tick.", "intermediate"),
                ("Why must a reference model be independent of the DUT's implementation style?", "mcq", ["To use more memory", "To avoid duplicating the same design bugs in the checker", "To skip waveform generation", "To remove clocks"], "To avoid duplicating the same design bugs in the checker", "A spec-driven golden model catches flaws that mirror-image checkers would miss.", "beginner"),
            ],
        },
        {
            "title": "AMBA Protocols Assessment",
            "category": "AMBA Protocols",
            "difficulty": "intermediate",
            "time_limit_min": 15,
            "passing_score": 70,
            "description": "APB phasing, AHB pipelining, and AXI4 channel rules.",
            "questions": [
                ("During the APB SETUP phase, what are the values of PSEL and PENABLE?", "mcq", ["PSEL=0, PENABLE=0", "PSEL=1, PENABLE=0", "PSEL=1, PENABLE=1", "PSEL=0, PENABLE=1"], "PSEL=1, PENABLE=0", "SETUP asserts PSEL while keeping PENABLE low; ACCESS raises PENABLE one cycle later.", "beginner"),
                ("What maximum address boundary must an AXI4 burst never cross?", "mcq", ["256 bytes", "1 KB", "4 KB", "64 KB"], "4 KB", "AXI4 prohibits bursts from crossing a 4 KB boundary to ensure slave decoding stays simple.", "intermediate"),
                ("How many independent channels does AXI4 define?", "mcq", ["2", "3", "4", "5"], "5", "AXI4 uses AW, W, B, AR, and R channels.", "beginner"),
            ],
        },
        {
            "title": "Timing Analysis (STA) Check",
            "category": "Timing Analysis",
            "difficulty": "intermediate",
            "time_limit_min": 15,
            "passing_score": 70,
            "description": "Setup/hold slack, skew, and clock uncertainty calculations.",
            "questions": [
                ("Scenario: T_clk=10ns, T_cq=1ns, T_comb=7.5ns, T_su=0.8ns, skew=0, uncertainty=0.2ns. What is setup slack?", "scenario", ["+0.5 ns", "-0.5 ns", "+1.5 ns", "0.0 ns"], "+0.5 ns", "Slack = 10 - (1 + 7.5 + 0.8 + 0.2) = +0.5 ns (passing).", "intermediate"),
                ("Which change worsens HOLD slack on a register-to-register path?", "mcq", ["Adding combinational delay on the data path", "Positive clock skew delaying the capture edge", "Slowing down the clock frequency", "Reducing launch clock latency"], "Positive clock skew delaying the capture edge", "A later capture edge gives fast launch data more time to overwrite the captured bit.", "advanced"),
                ("Recovery and removal checks apply to:", "mcq", ["Data-to-data paths", "Asynchronous reset de-assertion relative to clock", "SRAM refresh cycles", "IO pad drive strength"], "Asynchronous reset de-assertion relative to clock", "Recovery parallels setup and removal parallels hold for async control pins.", "intermediate"),
            ],
        },
        {
            "title": "ASIC Fundamentals Quiz",
            "category": "ASIC Fundamentals",
            "difficulty": "beginner",
            "time_limit_min": 12,
            "passing_score": 70,
            "description": "RTL-to-GDSII flow stages, DFT, power, and signoff.",
            "questions": [
                ("Which stage inserts scan chains to improve manufacturing fault observability and controllability?", "mcq", ["CTS", "DFT", "LVS", "Routing"], "DFT", "Design for Testability (DFT) inserts scan flops and ATPG infrastructure.", "beginner"),
                ("What does LVS verify before tape-out?", "mcq", ["Clock skew", "Layout matches schematic netlist connectivity and devices", "Power grid IR drop", "Dynamic switching factor"], "Layout matches schematic netlist connectivity and devices", "Layout Versus Schematic confirms physical silicon matches the golden netlist.", "beginner"),
                ("Which low-power technique shuts off the clock to idle flip-flop banks?", "mcq", ["Clock gating (ICG)", "Double patterning", "Metal fill", "Useful skew"], "Clock gating (ICG)", "Integrated clock gating eliminates unnecessary switching power in idle registers.", "beginner"),
            ],
        },
    ]

    for a_spec in specs:
        a = db.query(Assessment).filter(Assessment.title == a_spec["title"]).first()
        if not a:
            a = Assessment(
                title=a_spec["title"],
                description=a_spec["description"],
                category=a_spec["category"],
                difficulty=a_spec["difficulty"],
                time_limit_min=a_spec["time_limit_min"],
                passing_score=a_spec["passing_score"],
                published=True,
            )
            db.add(a)
            db.flush()
        existing_q = db.query(Question).filter(Question.assessment_id == a.id).count()
        if existing_q == 0:
            for q_text, q_type, opts, ans, exp, diff in a_spec["questions"]:
                db.add(
                    Question(
                        assessment_id=a.id,
                        question=q_text,
                        question_type=q_type,
                        options=opts,
                        correct_answer=ans,
                        explanation=exp,
                        difficulty=diff,
                    )
                )


def seed_database(db: Session) -> None:
    res_map = _ensure_resource_links(db)
    _ensure_demo_users(db)
    lessons_by_title = _ensure_courses(db, res_map)
    _ensure_roadmaps(db, res_map, lessons_by_title)
    _ensure_projects(db, res_map, lessons_by_title)
    _ensure_assessments(db)
    db.commit()
