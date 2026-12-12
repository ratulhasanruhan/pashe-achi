import json
from datetime import timedelta
from sqlalchemy.orm import Session

from app.models import (
    BadgeDefinition,
    CommunityHub,
    CommunityMembership,
    EvidenceAsset,
    HelpRequest,
    KnowledgePost,
    MicroPodSession,
    Organization,
    OrganizationVerification,
    RequesterConfirmation,
    SkillCatalog,
    TaskCompletion,
    User,
    VolunteerProfile,
    VolunteerSkillClaim,
    utcnow,
)
from app.services.auth import hash_password
from app.services.badge_engine import evaluate_and_award_badges_for_user
from app.services.confirmation import hash_confirmation_code
from app.services.storage import save_private_evidence


def seed_catalog(db: Session) -> None:
    """Seed the controlled Skill Catalog and 7 deterministic Badge Definitions in all environments (idempotent)."""
    existing_skills = {s.slug for s in db.query(SkillCatalog.slug).all()}
    catalog_skills = [
        SkillCatalog(
            id="skill_cv_review",
            slug="cv-review",
            name="CV Review",
            name_bn="সিভি পর্যালোচনা",
            category="Education",
            rubric_version="cv-review-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "structure_clarity", "label": "Structure & Clarity", "keywords": ["formatting", "section", "ats", "layout", "bullet", "resume", "cv"], "missing_hint": "annotated CV before/after example"},
                    {"key": "actionable_feedback", "label": "Actionable Feedback", "keywords": ["feedback", "quantified", "impact", "suggestion", "improved", "revision"], "missing_hint": "sample written feedback note"},
                    {"key": "privacy_respect", "label": "Applicant Privacy Respect", "keywords": ["redacted", "anonymized", "consent", "privacy"], "missing_hint": "redacted sample showing privacy care"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_digital_literacy",
            slug="digital-literacy",
            name="Digital Literacy",
            name_bn="ডিজিটাল সাক্ষরতা",
            category="Digital Skills",
            rubric_version="digital-literacy-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "everyday_tools", "label": "Everyday Digital Tools", "keywords": ["docs", "spreadsheet", "email", "browser", "forms", "office", "workshop"], "missing_hint": "workshop handout or tool guide"},
                    {"key": "online_safety", "label": "Online Safety & Hygiene", "keywords": ["phishing", "password", "2fa", "scam", "safety", "privacy"], "missing_hint": "digital safety checklist"},
                    {"key": "learner_accessibility", "label": "Accessible Instruction", "keywords": ["bangla", "beginner", "step-by-step", "plain", "mobile"], "missing_hint": "beginner-friendly step-by-step guide"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_basic_python",
            slug="basic-python",
            name="Basic Python",
            name_bn="প্রাথমিক পাইথন",
            category="Digital Skills",
            rubric_version="python-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "python_fundamentals", "label": "Python Fundamentals", "keywords": ["def", "function", "list", "dict", "loop", "python", "script"], "missing_hint": "Python script or notebook sample"},
                    {"key": "problem_solving", "label": "Problem Solving & Testing", "keywords": ["pytest", "test", "edge", "debug", "error", "assert"], "missing_hint": "unit test or debugging walkthrough"},
                    {"key": "documentation", "label": "Clear Code Explanation", "keywords": ["readme", "example", "tutorial", "explain", "guide"], "missing_hint": "learner-friendly README or notes"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_flutter",
            slug="flutter-development",
            name="Flutter Development",
            name_bn="ফ্লাটার ডেভেলপমেন্ট",
            category="Digital Skills",
            rubric_version="flutter-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "dart_fundamentals", "label": "Dart Fundamentals", "keywords": ["dart", "async", "future", "null-safety", "stream", "class", "model"], "missing_hint": "Dart null-safety / async code example"},
                    {"key": "widget_architecture", "label": "Widget Architecture", "keywords": ["widget", "stateless", "stateful", "provider", "bloc", "scaffold", "layout"], "missing_hint": "Flutter widget tree & state management example"},
                    {"key": "firebase_integration", "label": "Firebase Integration", "keywords": ["firebase", "firestore", "auth", "cloud_firestore", "fcm"], "missing_hint": "Firebase integration example"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_first_aid",
            slug="community-first-aid",
            name="Community First Aid Awareness",
            name_bn="প্রাথমিক চিকিৎসা সচেতনতা",
            category="Health & Emergency Relief",
            rubric_version="first-aid-v1",
            is_regulated=True,
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "authorized_training", "label": "Authorized Training Record", "keywords": ["red crescent", "certificate", "trainer", "authorized"], "missing_hint": "authorized training certificate for human review"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_tutoring",
            slug="academic-tutoring",
            name="Academic Tutoring (SSC / HSC / Univ)",
            name_bn="শিক্ষা ও টিউটরিং সহায়তা",
            category="Education & Tutoring",
            rubric_version="tutoring-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "lesson_clarity", "label": "Lesson Clarity", "keywords": ["lesson", "example", "worksheet", "math", "science", "explain"], "missing_hint": "sample study note or worked example"},
                    {"key": "student_support", "label": "Learner Support", "keywords": ["practice", "feedback", "exam", "revision", "student"], "missing_hint": "short summary of learner progress"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_disaster_relief",
            slug="disaster-relief-coordination",
            name="Disaster & Relief Coordination",
            name_bn="দুর্যোগ ও ত্রাণ সমন্বয়",
            category="Health & Emergency Relief",
            rubric_version="relief-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "logistics", "label": "Relief Logistics & Safety", "keywords": ["distribution", "checklist", "flood", "shelter", "coordination", "volunteer"], "missing_hint": "anonymized distribution checklist or field report"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_environment",
            slug="environmental-action",
            name="Environmental & Climate Action",
            name_bn="পরিবেশ ও জলবায়ু কার্যক্রম",
            category="Environment & Sustainability",
            rubric_version="env-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "field_action", "label": "Documented Green Initiative", "keywords": ["tree", "plantation", "cleanup", "plastic", "waste", "community"], "missing_hint": "cleanup/plantation summary or community plan"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_translation",
            slug="bangla-english-translation",
            name="Bangla–English Translation & Writing",
            name_bn="বাংলা–ইংরেজি অনুবাদ ও লেখালেখি",
            category="Arts, Culture & Translation",
            rubric_version="translation-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "accuracy", "label": "Bilingual Accuracy & Clarity", "keywords": ["translation", "bangla", "english", "document", "guide", "subtitle"], "missing_hint": "short redacted bilingual sample"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_elder_care",
            slug="elder-accessibility-support",
            name="Elder & Accessibility Support",
            name_bn="বয়স্ক ও বিশেষ চাহিদাসম্পন্ন সহায়তা",
            category="Elder & Family Care",
            rubric_version="elder-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "care_respect", "label": "Respectful Assistance", "keywords": ["elder", "senior", "accessibility", "escort", "reading", "assistance"], "missing_hint": "brief reflection or organization confirmation"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_event_org",
            slug="community-event-organizing",
            name="Community Event & Drive Organizing",
            name_bn="কমিউনিটি ইভেন্ট ও ক্যাম্পেইন পরিচালনা",
            category="Civic & Community Action",
            rubric_version="event-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "planning", "label": "Event Planning & Execution", "keywords": ["event", "blood drive", "workshop", "schedule", "volunteers", "attendance"], "missing_hint": "event schedule or organizer summary"},
                ]
            }),
        ),
        SkillCatalog(
            id="skill_financial_lit",
            slug="personal-finance-literacy",
            name="Personal Finance & Micro-Business Guidance",
            name_bn="ব্যক্তিগত অর্থায়ন ও ক্ষুদ্র ব্যবসা পরামর্শ",
            category="Career & Mentorship",
            rubric_version="finlit-v1",
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "budgeting", "label": "Practical Budgeting Guidance", "keywords": ["budget", "savings", "bookkeeping", "micro-business", "mobile banking"], "missing_hint": "simple budgeting sheet or guide"},
                ]
            }),
        ),
    ]
    for skill in catalog_skills:
        if skill.slug not in existing_skills:
            db.add(skill)

    existing_badges = {b.slug for b in db.query(BadgeDefinition.slug).all()}
    catalog_badges = [
        BadgeDefinition(
            id="bdef_first_helping_hand_v1",
            slug="FIRST_HELPING_HAND",
            name="First Helping Hand",
            name_bn="প্রথম সহায়তার হাত",
            family="Contribution milestones",
            description="Completed your first requester-confirmed micro-volunteering task on PasheAchi.",
            description_bn="পাশে আছি-তে প্রথম অনুরোধকারী-নিশ্চিতকৃত স্বেচ্ছাসেবা সম্পন্ন করেছেন।",
            criteria_text="At least 1 completed task with valid one-time requester confirmation.",
            criteria_text_bn="কমপক্ষে ১টি সম্পন্ন কাজ যাতে বৈধ অনুরোধকারীর নিশ্চিতকরণ রয়েছে।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 1}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_community_builder_v1",
            slug="COMMUNITY_BUILDER_10",
            name="Community Builder",
            name_bn="কমিউনিটি নির্মাতা",
            family="Contribution milestones",
            description="Delivered 10 distinct, requester-confirmed community help sessions.",
            description_bn="১০টি ভিন্ন অনুরোধকারী-নিশ্চিতকৃত কমিউনিটি সহায়তা সম্পন্ন করেছেন।",
            criteria_text="At least 10 distinct requester-confirmed completed tasks (excluding disputed or reversed tasks).",
            criteria_text_bn="কমপক্ষে ১০টি ভিন্ন অনুরোধকারী-নিশ্চিতকৃত সম্পন্ন কাজ (বিতর্কিত বা বাতিল কাজ বাদে)।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 10}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_consistent_helper_v1",
            slug="CONSISTENT_HELPER",
            name="Consistent Helper",
            name_bn="নিয়মিত সহায়ক",
            family="Reliability",
            description="Sustained community support across multiple months without safety incidents.",
            description_bn="কোনো নিরাপত্তা অভিযোগ ছাড়াই একাধিক মাস জুড়ে ধারাবাহিক কমিউনিটি সহায়তা।",
            criteria_text="At least 15 confirmed tasks across 3 separate calendar months with no unresolved serious safety finding.",
            criteria_text_bn="৩টি আলাদা মাসে কমপক্ষে ১৫টি নিশ্চিতকৃত কাজ এবং কোনো অমীমাংসিত নিরাপত্তা অভিযোগ নেই।",
            criteria_json=json.dumps({"rule_type": "consistent_months", "min_tasks": 15, "min_months": 3}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_skill_mentor_v1",
            slug="SKILL_MENTOR",
            name="Skill Mentor",
            name_bn="দক্ষতা মেন্টর",
            family="Skill and practice",
            description="Combined demonstrated or partner-verified skill with real category-matched mentoring.",
            description_bn="ব্যবহারিক বা অংশীদার-যাচাইকৃত দক্ষতার সাথে বাস্তব মেন্টরিং অবদান।",
            criteria_text="At least 1 skill at PRACTICAL_DEMONSTRATED or PARTNER_VERIFIED level plus 5 confirmed tasks in that skill category.",
            criteria_text_bn="কমপক্ষে ১টি ব্যবহারিক প্রমাণিত বা অংশীদার-যাচাইকৃত দক্ষতা এবং সেই বিভাগে ৫টি নিশ্চিতকৃত কাজ।",
            criteria_json=json.dumps({"rule_type": "skill_mentor", "min_category_tasks": 5}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_micro_pod_host_v1",
            slug="MICRO_POD_HOST",
            name="Micro-Pod Host",
            name_bn="মাইক্রো-পড হোস্ট",
            family="Mentoring and leadership",
            description="Hosted small-group peer learning pods with confirmed attendance.",
            description_bn="নিশ্চিত উপস্থিতিসহ ক্ষুদ্র-দলের পিয়ার লার্নিং সেশন পরিচালনা করেছেন।",
            criteria_text="At least 3 completed Micro-Pod sessions with attendance and host/participant confirmation.",
            criteria_text_bn="উপস্থিতি ও নিশ্চিতকরণসহ কমপক্ষে ৩টি সম্পন্ন মাইক্রো-পড সেশন।",
            criteria_json=json.dumps({"rule_type": "micro_pod_host", "min_pods": 3}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_knowledge_echo_v1",
            slug="KNOWLEDGE_ECHO_3",
            name="Knowledge Echo",
            name_bn="জ্ঞানের প্রতিধ্বনি",
            family="Knowledge sharing",
            description="Contributed reusable, privacy-reviewed community guides approved by moderators.",
            description_bn="মডারেটর-অনুমোদিত এবং গোপনীয়তা-পর্যালোচিত পুনরায় ব্যবহারযোগ্য গাইড প্রকাশ করেছেন।",
            criteria_text="At least 3 knowledge posts approved by a moderator and privacy-reviewed.",
            criteria_text_bn="মডারেটর-অনুমোদিত এবং গোপনীয়তা-পর্যালোচিত কমপক্ষে ৩টি জ্ঞানমূলক পোস্ট।",
            criteria_json=json.dumps({"rule_type": "knowledge_echo", "min_posts": 3}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_community_champion_v1",
            slug="COMMUNITY_CHAMPION_50",
            name="Community Champion",
            name_bn="কমিউনিটি চ্যাম্পিয়ন",
            family="Community impact",
            description="Extraordinary cross-category service record confirmed by community members.",
            description_bn="একাধিক বিভাগে কমিউনিটি-নিশ্চিতকৃত অসাধারণ স্বেচ্ছাসেবা।",
            criteria_text="At least 50 confirmed tasks across at least 2 categories with no unresolved serious safety finding.",
            criteria_text_bn="কমপক্ষে ২টি বিভাগে ৫০টি নিশ্চিতকৃত কাজ এবং কোনো অমীমাংসিত নিরাপত্তা অভিযোগ নেই।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 50, "min_categories": 2, "require_no_safety_finding": True}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_rising_helper_5_v1",
            slug="RISING_HELPER_5",
            name="Rising Helper",
            name_bn="উদীয়মান সহায়ক",
            family="Contribution milestones",
            description="Completed 5 requester-confirmed community help sessions across any field.",
            description_bn="যেকোনো ক্ষেত্রে ৫টি অনুরোধকারী-নিশ্চিতকৃত সহায়তা সম্পন্ন করেছেন।",
            criteria_text="At least 5 distinct requester-confirmed completed tasks.",
            criteria_text_bn="কমপক্ষে ৫টি ভিন্ন অনুরোধকারী-নিশ্চিতকৃত সম্পন্ন কাজ।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 5}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_impact_leader_25_v1",
            slug="IMPACT_LEADER_25",
            name="Impact Leader",
            name_bn="ইমপ্যাক্ট লিডার",
            family="Contribution milestones",
            description="Delivered 25 requester-confirmed acts of community service.",
            description_bn="২৫টি অনুরোধকারী-নিশ্চিতকৃত কমিউনিটি সেবা প্রদান করেছেন।",
            criteria_text="At least 25 distinct requester-confirmed tasks with a clear safety record.",
            criteria_text_bn="নিরাপদ রেকর্ডসহ কমপক্ষে ২৫টি নিশ্চিতকৃত কাজ।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 25, "require_no_safety_finding": True}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_cross_field_ally_v1",
            slug="CROSS_FIELD_ALLY",
            name="Cross-Field Ally",
            name_bn="বহুমুখী সহায়ক",
            family="Community breadth",
            description="Stepped up to help neighbors across at least 3 different fields.",
            description_bn="কমপক্ষে ৩টি ভিন্ন ক্ষেত্রে কমিউনিটিকে সহায়তা করেছেন।",
            criteria_text="At least 3 confirmed tasks spanning 3 or more distinct help categories.",
            criteria_text_bn="কমপক্ষে ৩টি ভিন্ন বিভাগে ৩টি নিশ্চিতকৃত কাজ।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 3, "min_categories": 3}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_community_bridge_v1",
            slug="COMMUNITY_BRIDGE",
            name="Community Bridge",
            name_bn="কমিউনিটি সেতু",
            family="Mutual aid",
            description="Embodies mutual aid by both helping others and confirming help received from peers.",
            description_bn="অন্যকে সাহায্য করা এবং কমিউনিটির সহায়তা নিশ্চিত করা — উভয় ভূমিকায় অবদান রেখেছেন।",
            criteria_text="At least 1 confirmed task helped as a volunteer AND at least 1 help request confirmed as a requester.",
            criteria_text_bn="স্বেচ্ছাসেবক হিসেবে কমপক্ষে ১টি এবং অনুরোধকারী হিসেবে কমপক্ষে ১টি নিশ্চিতকৃত কাজ।",
            criteria_json=json.dumps({"rule_type": "community_bridge"}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_rapid_responder_5_v1",
            slug="RAPID_RESPONDER_5",
            name="Rapid Responder",
            name_bn="দ্রুত সহায়ক",
            family="Reliability",
            description="Consistently answered community calls for help across multiple needs.",
            description_bn="একাধিক প্রয়োজনে দ্রুত কমিউনিটির পাশে দাঁড়িয়েছেন।",
            criteria_text="At least 5 confirmed tasks across 2 or more categories.",
            criteria_text_bn="কমপক্ষে ২টি বিভাগে ৫টি নিশ্চিতকৃত কাজ।",
            criteria_json=json.dumps({"rule_type": "confirmed_tasks_min", "min_tasks": 5, "min_categories": 2}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_verified_specialist_v1",
            slug="VERIFIED_SPECIALIST",
            name="Verified Specialist",
            name_bn="যাচাইকৃত বিশেষজ্ঞ",
            family="Skill and practice",
            description="Demonstrated practical or partner-verified competence in at least one skill.",
            description_bn="কমপক্ষে একটি দক্ষতায় ব্যবহারিক বা অংশীদার-যাচাইকৃত যোগ্যতা অর্জন করেছেন।",
            criteria_text="At least 1 skill claim at PRACTICAL_DEMONSTRATED or PARTNER_VERIFIED status.",
            criteria_text_bn="কমপক্ষে ১টি দক্ষতা ব্যবহারিক প্রমাণিত বা অংশীদার-যাচাইকৃত পর্যায়ে।",
            criteria_json=json.dumps({"rule_type": "verified_specialist", "min_skills": 1}),
            rule_version="1.0",
            active=True,
        ),
        BadgeDefinition(
            id="bdef_trust_steward_v1",
            slug="TRUST_STEWARD",
            name="Trust Steward",
            name_bn="আস্থার অভিভাবক",
            family="Community impact",
            description="Maintained a public, transparent Passport with 10+ confirmed tasks and zero safety incidents.",
            description_bn="কোনো নিরাপত্তা অভিযোগ ছাড়াই ১০+ নিশ্চিত কাজসহ স্বচ্ছ পাবলিক পাসপোর্ট।",
            criteria_text="Public Passport enabled, at least 10 confirmed tasks, and zero unresolved safety reports.",
            criteria_text_bn="পাবলিক পাসপোর্ট সক্রিয়, কমপক্ষে ১০টি নিশ্চিত কাজ এবং শূন্য নিরাপত্তা অভিযোগ।",
            criteria_json=json.dumps({"rule_type": "trust_steward", "min_tasks": 10}),
            rule_version="1.0",
            active=True,
        ),
    ]
    for bdef in catalog_badges:
        if bdef.slug not in existing_badges:
            db.add(bdef)
    db.commit()


def seed_demo_data(db: Session) -> None:
    """Seed PasheAchi skill catalog, 7 deterministic badges, and sample accounts for non-production testing."""
    seed_catalog(db)
    if db.query(User).first() is not None:
        return

    now = utcnow()

    # 1. Approved Partner Organization
    abc_club = Organization(
        id="org_abc_youth_club",
        name="ABC Youth Club",
        domain="abcyouthclub.org.bd",
        status="APPROVED",
        delegated_categories_json=json.dumps(["Education", "Digital Skills"]),
        verifier_policy="Authorized to attest Digital Literacy and CV Review claims after observed workshop participation.",
    )
    db.add(abc_club)
    db.flush()

    # 2. Demo Users (5 distinct roles from Section 3.1)
    ayesha = User(
        id="user_ayesha",
        auth_subject="sub_ayesha_rahman",
        email="ayesha@pasheachi.demo",
        phone="+8801711000001",
        password_hash=hash_password("demo1234"),
        role="volunteer",
        organization_id=abc_club.id,
        email_verified_at=now - timedelta(days=90),
        phone_verified_at=now - timedelta(days=88),
    )
    tanvir = User(
        id="user_tanvir",
        auth_subject="sub_tanvir_ahmed",
        email="tanvir@pasheachi.demo",
        phone="+8801711000002",
        password_hash=hash_password("demo1234"),
        role="requester",
        email_verified_at=now - timedelta(days=45),
        phone_verified_at=now - timedelta(days=44),
    )
    nusrat = User(
        id="user_nusrat",
        auth_subject="sub_nusrat_reviewer",
        email="nusrat@pasheachi.demo",
        password_hash=hash_password("demo1234"),
        role="reviewer",
        email_verified_at=now - timedelta(days=120),
    )
    partner_verifier = User(
        id="user_partner_abc",
        auth_subject="sub_abc_verifier",
        email="verifier@abcyouthclub.org.bd",
        password_hash=hash_password("demo1234"),
        role="org_verifier",
        organization_id=abc_club.id,
        email_verified_at=now - timedelta(days=100),
    )
    admin_user = User(
        id="user_admin",
        auth_subject="sub_pasheachi_admin",
        email="admin@pasheachi.demo",
        password_hash=hash_password("demo1234"),
        role="admin",
        email_verified_at=now - timedelta(days=180),
    )
    db.add_all([ayesha, tanvir, nusrat, partner_verifier, admin_user])
    db.flush()

    # 3. Volunteer Profile for Ayesha Rahman (Section 4.3)
    ayesha_profile = VolunteerProfile(
        user_id=ayesha.id,
        public_slug="vol_7f29a8c1",
        display_name="Ayesha Rahman",
        bio="University student volunteer helping first-generation learners with CV reviews, digital literacy workshops, and beginner coding clinics.",
        focus_area="Education and Digital Skills",
        broad_region="Chattogram Division",
        languages_json=json.dumps(["Bangla", "English"]),
        visibility="public",
        show_location=True,
        show_contact_verified=True,
        show_organization=True,
        show_stats=True,
        consent_published_at=now - timedelta(days=80),
    )
    db.add(ayesha_profile)

    # 5. Ayesha's Skill Claims (Section 4.3 + Section 17 Flutter Demo!)
    claim_cv = VolunteerSkillClaim(
        id="claim_ayesha_cv",
        user_id=ayesha.id,
        skill_id="skill_cv_review",
        status="PRACTICAL_DEMONSTRATED",
        claimed_level="advanced",
        description="Reviewed 20+ student resumes with anonymized before/after ATS feedback.",
        visibility="public",
        assessed_at=now - timedelta(days=30),
    )
    claim_dl = VolunteerSkillClaim(
        id="claim_ayesha_dl",
        user_id=ayesha.id,
        skill_id="skill_digital_literacy",
        status="PARTNER_VERIFIED",
        claimed_level="advanced",
        description="Led Bangla mobile-first digital safety and Google Workspace clinics at ABC Youth Club.",
        visibility="public",
        verified_org_name=abc_club.name,
        assessed_at=now - timedelta(days=20),
    )
    claim_py = VolunteerSkillClaim(
        id="claim_ayesha_py",
        user_id=ayesha.id,
        skill_id="skill_basic_python",
        status="AI_ASSISTED_REVIEW",
        claimed_level="intermediate",
        description="Mentored beginners on Python loops, functions, and CSV parsing exercises.",
        visibility="public",
        assessed_at=now - timedelta(days=10),
    )
    claim_flutter = VolunteerSkillClaim(
        id="claim_ayesha_flutter",
        user_id=ayesha.id,
        skill_id="skill_flutter",
        status="EVIDENCE_SUBMITTED",
        claimed_level="intermediate",
        description="Built and maintained a community study tracker app in Flutter & Dart.",
        visibility="public",
    )
    db.add_all([claim_cv, claim_dl, claim_py, claim_flutter])
    db.flush()

    # Partner Verification record for Digital Literacy
    db.add(
        OrganizationVerification(
            org_id=abc_club.id,
            user_id=ayesha.id,
            claim_id=claim_dl.id,
            category="Digital Skills",
            status="VERIFIED",
            evidence_ref="ABC-WORKSHOP-2026-Q3",
            reviewer_id=partner_verifier.id,
            note="Observed Ayesha co-facilitate 3 community digital literacy sessions in Chattogram.",
            verified_at=now - timedelta(days=20),
        )
    )

    # Evidence pack for Ayesha's Flutter skill claim (Section 17 demo: Dart STRONG, Widget ADEQUATE, Firebase NOT_SHOWN!)
    ev1_bytes = b"Dart null-safety async Future Stream repository class model implementation for PasheAchi Study Tracker."
    ev1_key = save_private_evidence(ev1_bytes, ".txt")
    ev2_bytes = b"Flutter StatelessWidget and StatefulWidget architecture with Provider layout and responsive Scaffold."
    ev2_key = save_private_evidence(ev2_bytes, ".txt")

    db.add_all([
        EvidenceAsset(
            id="ev_flutter_dart_1",
            owner_id=ayesha.id,
            claim_id=claim_flutter.id,
            object_key=ev1_key,
            original_filename="dart_repository_sample.txt",
            mime_type="text/plain",
            size_bytes=len(ev1_bytes),
            checksum="demo_sha256_ev1",
            extracted_text=ev1_bytes.decode("utf-8"),
            evidence_kind="repo",
            visibility="private",
            scan_status="CLEAN",
        ),
        EvidenceAsset(
            id="ev_flutter_widget_2",
            owner_id=ayesha.id,
            claim_id=claim_flutter.id,
            object_key=ev2_key,
            original_filename="widget_architecture_notes.txt",
            mime_type="text/plain",
            size_bytes=len(ev2_bytes),
            checksum="demo_sha256_ev2",
            extracted_text=ev2_bytes.decode("utf-8"),
            evidence_kind="portfolio",
            visibility="private",
            scan_status="CLEAN",
        ),
    ])

    # 7. Seed 9 requester-confirmed tasks for Ayesha (so confirming task #10 during the live demo unlocks COMMUNITY_BUILDER_10!)
    # Spread across 2 months and 2 categories ("Education" x 5, "Digital Skills" x 4)
    task_specs = [
        ("req_01", "Undergraduate CV Formatting Review", "Education", 62),
        ("req_02", "Scholarship Personal Statement Checklist", "Education", 55),
        ("req_03", "Google Docs Mobile Resume Clinic", "Digital Skills", 48),
        ("req_04", "Internship Cover Letter Feedback", "Education", 40),
        ("req_05", "Two-Factor Authentication Setup Guide", "Digital Skills", 32),
        ("req_06", "Entry-Level Software CV Review", "Education", 24),
        ("req_07", "Spreadsheet Budget Template Walkthrough", "Digital Skills", 18),
        ("req_08", "Graduate Application CV Polish", "Education", 11),
        ("req_09", "Safe Email & Phishing Awareness Session", "Digital Skills", 5),
    ]
    for req_id, title, cat, days_ago in task_specs:
        ts = now - timedelta(days=days_ago)
        hr = HelpRequest(
            id=req_id,
            requester_id=tanvir.id,
            assigned_volunteer_id=ayesha.id,
            title=title,
            category=cat,
            description=f"Micro-volunteering session: {title}",
            status="CONFIRMED",
            created_at=ts - timedelta(hours=2),
        )
        db.add(hr)
        db.flush()

        tc = TaskCompletion(
            id=f"comp_{req_id}",
            request_id=hr.id,
            volunteer_id=ayesha.id,
            completion_status="CONFIRMED",
            completion_note=f"Completed {title} and shared summary checklist.",
            estimated_minutes=35,
            completed_at=ts,
            confirmed_at=ts + timedelta(minutes=12),
        )
        db.add(tc)
        db.flush()

        salt = f"seed_salt_{req_id}"
        db.add(
            RequesterConfirmation(
                completion_id=tc.id,
                code_hash=hash_confirmation_code("DEMO99", salt),
                salt=salt,
                expires_at=ts + timedelta(minutes=10),
                attempts=0,
                max_attempts=5,
                confirmed_at=ts + timedelta(minutes=12),
                feedback_note="Very helpful and clear guidance.",
            )
        )

    # Task #10: Assigned to Ayesha and ready to be completed & confirmed live in the 3-minute judging demo!
    demo_task_10 = HelpRequest(
        id="req_10_demo",
        requester_id=tanvir.id,
        assigned_volunteer_id=ayesha.id,
        title="Final-Year Student CV & LinkedIn Review (Task #10)",
        category="Education",
        description="30-minute CV structure review and actionable bullet-point feedback for a graduating student.",
        status="ASSIGNED",
        created_at=now - timedelta(hours=3),
    )
    db.add(demo_task_10)

    # 8. Seed 4 Micro-Pod Sessions & 6 Approved Knowledge Contributions (Section 4.3)
    for i, pod_title in enumerate([
        "Bangla CV Clinic for Fresh Graduates",
        "Smartphone Digital Safety for Families",
        "Intro to Python Functions Study Pod",
        "Scholarship Essay Peer Workshop",
    ], start=1):
        db.add(
            MicroPodSession(
                host_user_id=ayesha.id,
                title=pod_title,
                category="Education" if i % 2 == 1 else "Digital Skills",
                attendee_count=8 + i * 2,
                host_confirmed=True,
                participant_confirmed=True,
                status="COMPLETED",
                completed_at=now - timedelta(days=i * 14),
            )
        )

    for i, post_title in enumerate([
        "One-Page Student CV Checklist (Bangla + English)",
        "How to Spot Mobile Banking Phishing Scams",
        "Beginner Python Error Messages Explained Simply",
        "Free Offline Digital Literacy Handout",
        "Preparing for Your First Remote Interview",
        "Organizing Study Notes with Free Cloud Tools",
    ], start=1):
        db.add(
            KnowledgePost(
                author_user_id=ayesha.id,
                title=post_title,
                category="Education" if i % 2 == 1 else "Digital Skills",
                privacy_reviewed=True,
                moderator_approved=True,
                approved_by=nusrat.id,
                approved_at=now - timedelta(days=i * 9),
            )
        )

    db.flush()

    # 9. Deterministically evaluate Ayesha's initial eligible badges & issue real Ed25519 signed credentials!
    # With 9 tasks, 4 pods, 6 posts, and PRACTICAL_DEMONSTRATED CV Review (5 Education tasks),
    # Ayesha earns: FIRST_HELPING_HAND, SKILL_MENTOR, MICRO_POD_HOST, KNOWLEDGE_ECHO_3.
    # COMMUNITY_BUILDER_10 is at 9/10 — ready to unlock live when Task #10 is confirmed!
    evaluate_and_award_badges_for_user(db, ayesha.id, actor_id="system")
    db.commit()


def seed_community_showcase(db: Session) -> None:
    """
    Idempotently seeds realistic cross-field community data (open help requests + verified member passports)
    so a fresh deployment is immediately vibrant and browsable across all fields.
    """
    seed_catalog(db)
    if db.query(HelpRequest).filter(HelpRequest.status == "OPEN").count() >= 3:
        return

    now = utcnow()
    showcase_members = [
        {
            "id": "member_ayesha",
            "email": "ayesha.community@pasheachi.org",
            "slug": "vol_7f29a8c1",
            "name": "Ayesha Rahman",
            "region": "Dhaka Division",
            "focus": "Education, Career Mentoring & Community Relief",
            "bio": "Community mentor helping students with CVs, tutoring, flood-relief checklists, and bilingual guides.",
        },
        {
            "id": "member_mehedi",
            "email": "mehedi.community@pasheachi.org",
            "slug": "vol_3a91c4e2",
            "name": "Mehedi Hasan",
            "region": "Chattogram Division",
            "focus": "Environment, Civic Action & Elder Support",
            "bio": "Neighborhood organizer running weekend tree-planting drives, river cleanups, and senior citizen tech help.",
        },
        {
            "id": "member_farhana",
            "email": "farhana.community@pasheachi.org",
            "slug": "vol_8d42b1f9",
            "name": "Farhana Akter",
            "region": "Sylhet Division",
            "focus": "Health Awareness, Translation & Family Support",
            "bio": "Public health graduate translating community health notices into plain Bangla and supporting local clinics.",
        },
    ]

    users_map = {}
    for m in showcase_members:
        u = db.query(User).filter(User.email == m["email"]).first()
        if not u:
            u = User(
                id=m["id"],
                auth_subject=f"sub_{m['id']}",
                email=m["email"],
                password_hash=hash_password("PasheAchi#2026"),
                role="volunteer",
                email_verified_at=now - timedelta(days=90),
            )
            db.add(u)
            db.flush()
            db.add(
                VolunteerProfile(
                    user_id=u.id,
                    public_slug=m["slug"],
                    display_name=m["name"],
                    bio=m["bio"],
                    focus_area=m["focus"],
                    broad_region=m["region"],
                    languages_json=json.dumps(["Bangla", "English"]),
                    visibility="public",
                    show_location=True,
                    show_contact_verified=True,
                    show_organization=True,
                    show_stats=True,
                    consent_published_at=now - timedelta(days=80),
                )
            )
            db.flush()
        users_map[m["id"]] = u

    ayesha = users_map["member_ayesha"]
    mehedi = users_map["member_mehedi"]
    farhana = users_map["member_farhana"]

    # Seed verified skill claims for Ayesha & Mehedi if missing
    if db.query(VolunteerSkillClaim).filter(VolunteerSkillClaim.user_id == ayesha.id).count() == 0:
        db.add_all([
            VolunteerSkillClaim(
                user_id=ayesha.id,
                skill_id="skill_cv_review",
                claimed_level="advanced",
                description="Reviewed 30+ student and scholarship CVs.",
                status="PRACTICAL_DEMONSTRATED",
                visibility="public",
            ),
            VolunteerSkillClaim(
                user_id=ayesha.id,
                skill_id="skill_tutoring",
                claimed_level="advanced",
                description="HSC English and university admission tutoring.",
                status="PRACTICAL_DEMONSTRATED",
                visibility="public",
            ),
            VolunteerSkillClaim(
                user_id=mehedi.id,
                skill_id="skill_environment",
                claimed_level="advanced",
                description="Coordinated neighborhood cleanup and tree plantation drives.",
                status="PRACTICAL_DEMONSTRATED",
                visibility="public",
            ),
            VolunteerSkillClaim(
                user_id=farhana.id,
                skill_id="skill_translation",
                claimed_level="advanced",
                description="Translated maternal health and flood safety leaflets into plain Bangla.",
                status="PRACTICAL_DEMONSTRATED",
                visibility="public",
            ),
        ])
        db.flush()

    # Seed confirmed cross-field tasks so showcase members earn rich Credly-style signed badges!
    if db.query(TaskCompletion).filter(TaskCompletion.volunteer_id == ayesha.id).count() == 0:
        confirmed_specs = [
            (ayesha.id, mehedi.id, "HSC Physics Revision Checklist", "Education & Tutoring", 55),
            (ayesha.id, farhana.id, "Scholarship CV & Motivation Letter Review", "Career & Mentorship", 48),
            (ayesha.id, mehedi.id, "Flood Relief Family Supply Inventory Sheet", "Health & Emergency Relief", 40),
            (ayesha.id, farhana.id, "Neighborhood Plastic-Free Market Awareness", "Environment & Sustainability", 32),
            (ayesha.id, mehedi.id, "Helping Senior Neighbor Set Up Online Utility Bill", "Elder & Family Care", 25),
            (ayesha.id, farhana.id, "Bangla Translation of Community Clinic Notice", "Arts, Culture & Translation", 18),
            (ayesha.id, mehedi.id, "Small Shopkeeper Excel Bookkeeping Setup", "Technology & Digital", 14),
            (ayesha.id, farhana.id, "Local Blood Donation Drive Volunteer Roster", "Civic & Community Action", 10),
            (ayesha.id, mehedi.id, "Undergraduate Internship Mock Interview", "Career & Mentorship", 6),
            (ayesha.id, farhana.id, "First-Year University Study Plan Session", "Education & Tutoring", 3),
            # Mehedi helps Ayesha (also unlocks Community Bridge for Ayesha!)
            (mehedi.id, ayesha.id, "Weekend Rooftop Composting & Tree Sapling Setup", "Environment & Sustainability", 20),
            (mehedi.id, farhana.id, "Ward Park Cleanup Volunteer Coordination", "Civic & Community Action", 12),
            (mehedi.id, ayesha.id, "Wheelchair Ramp Accessibility Check for Community Hall", "Elder & Family Care", 7),
            # Farhana helps Mehedi
            (farhana.id, mehedi.id, "Plain-Bangla Dengue Prevention Flyer Translation", "Health & Emergency Relief", 15),
            (farhana.id, ayesha.id, "Bilingual Subtitles for Youth Science Video", "Arts, Culture & Translation", 9),
        ]
        for idx, (vol_id, req_id, title, cat, days_ago) in enumerate(confirmed_specs, start=1):
            ts = now - timedelta(days=days_ago)
            hr = HelpRequest(
                requester_id=req_id,
                assigned_volunteer_id=vol_id,
                title=title,
                category=cat,
                description=f"Community help session: {title}.",
                status="CONFIRMED",
                created_at=ts - timedelta(hours=2),
            )
            db.add(hr)
            db.flush()
            tc = TaskCompletion(
                request_id=hr.id,
                volunteer_id=vol_id,
                completion_status="CONFIRMED",
                completion_note=f"Completed {title}.",
                estimated_minutes=35,
                completed_at=ts,
                confirmed_at=ts + timedelta(minutes=10),
            )
            db.add(tc)
            db.flush()
            salt = f"showcase_salt_{idx}"
            db.add(
                RequesterConfirmation(
                    completion_id=tc.id,
                    code_hash=hash_confirmation_code("LIVE99", salt),
                    salt=salt,
                    expires_at=ts + timedelta(minutes=15),
                    attempts=0,
                    max_attempts=5,
                    confirmed_at=ts + timedelta(minutes=10),
                    feedback_note="Confirmed community help session.",
                )
            )
        db.flush()

        for uid in (ayesha.id, mehedi.id, farhana.id):
            evaluate_and_award_badges_for_user(db, uid, actor_id="system")

    # Seed 8 diverse OPEN community help requests across ALL fields!
    open_requests = [
        (
            farhana.id,
            "Translate a 1-page maternal nutrition leaflet into simple Bangla",
            "Arts, Culture & Translation",
            "Our local clinic in Sylhet has an English nutrition handout for new mothers. Looking for a volunteer to help translate it into clear, everyday Bangla (~30 min).",
        ),
        (
            mehedi.id,
            "Need 2 volunteers to plan a Saturday morning neighborhood canal cleanup",
            "Environment & Sustainability",
            "Organizing a 1-hour community cleanup near Halishahar. Need help drafting a simple safety checklist and volunteer sign-up plan.",
        ),
        (
            ayesha.id,
            "SSC Mathematics quadratic equations practice session for a 10th grader",
            "Education & Tutoring",
            "Helping a neighborhood student prepare for upcoming SSC mock exams. Looking for a friendly volunteer to walk through 5 practice problems (~30 min).",
        ),
        (
            mehedi.id,
            "Help a senior neighbor set up Bangla voice typing & scam-call blocking",
            "Elder & Family Care",
            "My elderly uncle wants to message family easily in Bangla and avoid spam calls on Android. Looking for a patient 20-minute walkthrough.",
        ),
        (
            farhana.id,
            "Organize a blood-donor contact checklist for a university campus drive",
            "Health & Emergency Relief",
            "Preparing a privacy-safe volunteer coordination sheet for next week's Red Crescent campus blood donation camp.",
        ),
        (
            ayesha.id,
            "Mock job interview & CV polish for a first-generation graduate",
            "Career & Mentorship",
            "Recent graduate applying for entry-level NGO and operations roles. Would love 25 minutes of constructive CV feedback and 3 practice questions.",
        ),
        (
            mehedi.id,
            "Simple Google Sheet for tracking a women's tailoring cooperative's monthly orders",
            "Technology & Digital",
            "A 6-member neighborhood tailoring group wants a clean, mobile-friendly spreadsheet to track orders, fabric costs, and monthly savings.",
        ),
        (
            farhana.id,
            "Coordinate winter blanket collection drop-off schedule for 3 wards",
            "Civic & Community Action",
            "Putting together a simple weekend collection timetable and volunteer shift list for our winter warm-clothes drive.",
        ),
    ]
    for req_id, title, cat, desc in open_requests:
        if not db.query(HelpRequest).filter(HelpRequest.title == title).first():
            db.add(
                HelpRequest(
                    requester_id=req_id,
                    title=title,
                    category=cat,
                    description=desc,
                    status="OPEN",
                )
            )

    # Seed grassroots Community Volunteer Hubs (e.g. Alor School for street children!)
    community_hubs = [
        (
            "alor-school-street-children",
            "Alor School (আলোর স্কুল)",
            "Education & Tutoring",
            "Dhaka Division",
            "Open-air community school teaching basic Bangla, English, Math, drawing, and hygiene to street children. Any volunteer can drop in and teach a 2-hour session!",
            "Teach Street Children (Bangla, Math & Drawing)",
            "Fridays & Saturdays · 9:00–11:00 AM",
            25,
            ayesha.id,
        ),
        (
            "sobuj-chattogram-green-drive",
            "Sobuj Chattogram Green Collective",
            "Environment & Sustainability",
            "Chattogram Division",
            "Neighborhood youth collective planting native saplings, running plastic-free drives, and cleaning local canals every weekend.",
            "Weekend Tree Planting & Canal Cleanup Volunteer",
            "Saturdays · 7:30–10:00 AM",
            30,
            mehedi.id,
        ),
        (
            "sylhet-blood-relief-circle",
            "Sylhet Blood & Flood Relief Circle",
            "Health & Emergency Relief",
            "Sylhet Division",
            "Volunteer-led emergency blood donor network and monsoon relief coordination hub supporting families across Sylhet.",
            "Relief Packing & Blood Donor Coordinator",
            "On-call & Weekly Sundays",
            40,
            farhana.id,
        ),
        (
            "probin-bondhu-senior-care",
            "Probin Bondhu Senior Care Network",
            "Elder & Family Care",
            "Rajshahi Division",
            "Helping elderly neighbors with smartphone basics, reading, medication reminders, and safe accompaniment to local clinics.",
            "Senior Companion & Digital Helper",
            "Flexible · 2 hrs/week",
            15,
            mehedi.id,
        ),
    ]
    for slug, name, cat, region, desc, role, schedule, spots, owner_id in community_hubs:
        if not db.query(CommunityHub).filter(CommunityHub.slug == slug).first():
            db.add(
                CommunityHub(
                    slug=slug,
                    name=name,
                    category=cat,
                    broad_region=region,
                    description=desc,
                    volunteer_role=role,
                    schedule=schedule,
                    spots_needed=spots,
                    created_by_user_id=owner_id,
                    status="OPEN",
                )
            )

    db.commit()

