"""Community API views — follow, unfollow, network, leaderboard, search."""

from django.contrib.auth import get_user_model
from django.db.models import Q, Exists, OuterRef, Subquery, Value, BooleanField
from django.utils import timezone
from rest_framework import status, throttling
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import StudentBlock, StudentFollow

User = get_user_model()


def _blocked_ids(user):
    return set(StudentBlock.objects.filter(blocker=user).values_list("blocked_id", flat=True)) | set(
        StudentBlock.objects.filter(blocked=user).values_list("blocker_id", flat=True)
    )


def _get_buddy_ids(user):
    """Return a set of user IDs that are mutual follows with the given user."""
    following_ids = set(
        StudentFollow.objects.filter(follower=user).values_list("following_id", flat=True)
    )
    follower_ids = set(
        StudentFollow.objects.filter(following=user).values_list("follower_id", flat=True)
    )
    return (following_ids & follower_ids) - _blocked_ids(user)


def _user_card(user, stats=None, is_mutual=None):
    """Serialize a user into a compact card dict."""
    if stats is None:
        stats = getattr(user, "learning_stats", None)
    study_focus = ""
    mode = getattr(user, "active_mode", "")
    uni_prof = getattr(user, "university_profile", None) if hasattr(user, "university_profile") else None
    asp_prof = getattr(user, "aspirant_profile", None) if hasattr(user, "aspirant_profile") else None
    if mode == "university" and uni_prof and uni_prof.department:
        study_focus = f"{uni_prof.department} · {uni_prof.level}L" if uni_prof.level else uni_prof.department
    elif asp_prof:
        study_focus = f"{asp_prof.get_exam_type_display()} {asp_prof.target_year}"
    elif uni_prof and uni_prof.department:
        study_focus = uni_prof.department
    card = {
        "public_id": user.public_id,
        "username": user.username,
        "avatar": user.avatar or "",
        "gender": user.gender or "",
        "study_focus": study_focus,
        "university_name": uni_prof.university_name if uni_prof else "",
        "department": uni_prof.department if uni_prof else "",
        "active_mode": mode or "aspirant",
    }
    if stats:
        card.update({
            "xp": stats.xp,
            "level": stats.level,
            "streak": stats.live_current_streak,
            "active_today": stats.last_study_date == timezone.localdate(),
        })
    else:
        card.update({"xp": 0, "level": 1, "streak": 0, "active_today": False})
    if is_mutual is not None:
        card["is_mutual"] = is_mutual
    return card


class FollowView(APIView):
    """POST /api/community/follow/ — Follow another student by public_id."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        public_id = str(request.data.get("public_id") or "").strip().upper()
        if not public_id:
            return Response({"detail": "public_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            target = User.objects.get(public_id__iexact=public_id, is_active=True)
        except User.DoesNotExist:
            return Response({"detail": "Student not found."}, status=status.HTTP_404_NOT_FOUND)

        if target == request.user:
            return Response({"detail": "You cannot follow yourself."}, status=status.HTTP_400_BAD_REQUEST)
        if target.id in _blocked_ids(request.user):
            return Response({"detail": "This connection is unavailable."}, status=status.HTTP_403_FORBIDDEN)

        _, created = StudentFollow.objects.get_or_create(follower=request.user, following=target)
        if not created:
            return Response({"detail": "Already following this student."}, status=status.HTTP_200_OK)

        # Check if now mutual
        is_mutual = StudentFollow.objects.filter(follower=target, following=request.user).exists()

        return Response({
            "detail": "Followed successfully.",
            "is_mutual": is_mutual,
            "counts": _counts_for(request.user),
        }, status=status.HTTP_201_CREATED)


class UnfollowView(APIView):
    """POST /api/community/unfollow/ — Unfollow a student by public_id."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        public_id = str(request.data.get("public_id") or "").strip().upper()
        if not public_id:
            return Response({"detail": "public_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            target = User.objects.get(public_id__iexact=public_id)
        except User.DoesNotExist:
            return Response({"detail": "Student not found."}, status=status.HTTP_404_NOT_FOUND)

        deleted, _ = StudentFollow.objects.filter(follower=request.user, following=target).delete()
        if not deleted:
            return Response({"detail": "You were not following this student."}, status=status.HTTP_200_OK)

        return Response({
            "detail": "Unfollowed successfully.",
            "counts": _counts_for(request.user),
        }, status=status.HTTP_200_OK)


class NetworkView(APIView):
    """GET /api/community/network/ — Return social graph: buddies, followers, following, counts."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        buddy_ids = _get_buddy_ids(user)

        # Buddies (mutual) — with stats
        buddy_users = User.objects.filter(id__in=buddy_ids, is_active=True).select_related("learning_stats", "university_profile", "aspirant_profile")
        buddies = [_user_card(u, is_mutual=True) for u in buddy_users]

        # Followers
        follower_ids_qs = StudentFollow.objects.filter(following=user).values_list("follower_id", flat=True)
        follower_users = User.objects.filter(id__in=follower_ids_qs, is_active=True).exclude(id__in=_blocked_ids(user)).select_related("learning_stats", "university_profile", "aspirant_profile")
        followers = [_user_card(u, is_mutual=(u.id in buddy_ids)) for u in follower_users]

        # Following
        following_ids_qs = StudentFollow.objects.filter(follower=user).values_list("following_id", flat=True)
        following_users = User.objects.filter(id__in=following_ids_qs, is_active=True).exclude(id__in=_blocked_ids(user)).select_related("learning_stats", "university_profile", "aspirant_profile")
        following = [_user_card(u, is_mutual=(u.id in buddy_ids)) for u in following_users]

        return Response({
            "counts": {
                "followers": len(followers),
                "following": len(following),
                "buddies": len(buddies),
            },
            "buddies": sorted(buddies, key=lambda b: b["xp"], reverse=True),
            "followers": followers,
            "following": following,
        })


class LeaderboardView(APIView):
    """GET /api/community/leaderboard/ — Buddies leaderboard ranked by XP."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        buddy_ids = _get_buddy_ids(user)

        # Include self + buddies
        all_ids = buddy_ids | {user.id}
        users = User.objects.filter(id__in=all_ids, is_active=True).select_related("learning_stats")

        entries = []
        for u in users:
            stats = getattr(u, "learning_stats", None)
            entries.append({
                "public_id": u.public_id,
                "username": u.username,
                "avatar": u.avatar or "",
                "gender": u.gender or "",
                "xp": stats.xp if stats else 0,
                "level": stats.level if stats else 1,
                "streak": stats.live_current_streak if stats else 0,
                "is_you": u.id == user.id,
            })

        # Sort by XP descending, then username
        entries.sort(key=lambda e: (-e["xp"], e["username"]))

        # Add rank position
        for i, entry in enumerate(entries, 1):
            entry["rank"] = i

        return Response({"leaderboard": entries})


class SearchView(APIView):
    """Search students by public ID or username; never use private contact details."""
    permission_classes = [IsAuthenticated]
    throttle_classes = [throttling.ScopedRateThrottle]
    throttle_scope = "community_search"

    def get(self, request):
        raw_query = (request.query_params.get("q") or "").strip()
        suggested = request.query_params.get("suggested") == "1"
        base_qs = User.objects.filter(is_active=True).exclude(
            id__in=_blocked_ids(request.user)
        ).select_related("learning_stats", "university_profile", "aspirant_profile")

        if suggested and not raw_query:
            results = base_qs.exclude(id=request.user.id).order_by("-learning_stats__xp", "username")[:12]
        else:
            if len(raw_query) < 2:
                return Response(
                    {"detail": "Search query must be at least 2 characters."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            clean_query = raw_query.strip()

            # Keep directory discovery to public identifiers; do not expose names,
            # email addresses, or phone numbers through a searchable endpoint.
            q_filter = (
                Q(public_id__iexact=clean_query)
                | Q(username__icontains=clean_query)
                | Q(university_profile__department__icontains=clean_query)
            )
            results = base_qs.filter(q_filter)[:25]

        # Determine follow state for each result
        following_ids = set(
            StudentFollow.objects.filter(follower=request.user).values_list("following_id", flat=True)
        )
        follower_ids = set(
            StudentFollow.objects.filter(following=request.user).values_list("follower_id", flat=True)
        )

        entries = []
        for u in results:
            if u.id == request.user.id:
                follow_state = "self"
            else:
                i_follow = u.id in following_ids
                they_follow = u.id in follower_ids
                if i_follow and they_follow:
                    follow_state = "mutual"
                elif i_follow:
                    follow_state = "following"
                elif they_follow:
                    follow_state = "followed_by"
                else:
                    follow_state = "none"

            card = _user_card(u)
            card["follow_state"] = follow_state
            card["is_self"] = (u.id == request.user.id)
            entries.append(card)

        return Response({"results": entries})


def _counts_for(user):
    """Return follower/following/buddy counts for a user."""
    following_count = StudentFollow.objects.filter(follower=user).count()
    follower_count = StudentFollow.objects.filter(following=user).count()
    buddy_count = len(_get_buddy_ids(user))
    return {
        "followers": follower_count,
        "following": following_count,
        "buddies": buddy_count,
    }
