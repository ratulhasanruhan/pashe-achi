import json
from datetime import timedelta
from sqlalchemy.orm import Session

from app.models import (
    BadgeDefinition,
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
            category="Health & Safety",
            rubric_version="first-aid-v1",
            is_regulated=True,
            rubric_json=json.dumps({
                "criteria": [
                    {"key": "authorized_training", "label": "Authorized Training Record", "keywords": ["red crescent", "certificate", "trainer", "authorized"], "missing_hint": "authorized training certificate for human review"},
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
