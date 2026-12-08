package com.minierp.backend.support;

/** Unchanged phase-one query, retained only as a measurement comparator. */
public final class LegacyProjectSummary {
    public static final String SELECT = """
 SELECT p.*,u.user_name AS leader_name,pos.name AS leader_title,
 COALESCE(m.members,0) AS member_count,COALESCE(m.mine,0) AS is_member,COALESCE(t.total,0) AS task_count,
 COALESCE(t.done,0) AS done_count,COALESCE(t.overdue,0) AS overdue_count
 FROM projects p LEFT JOIN users u ON u.id=p.leader_id LEFT JOIN positions pos ON pos.id=u.position_id
 LEFT JOIN (SELECT project_id,COUNT(*) AS members,SUM(CASE WHEN user_id=:actor THEN 1 ELSE 0 END) AS mine FROM project_members GROUP BY project_id) m ON m.project_id=p.id
 LEFT JOIN (SELECT project_id,COUNT(*) AS total,SUM(CASE WHEN task_status='DONE' THEN 1 ELSE 0 END) AS done,
 SUM(CASE WHEN task_status<>'DONE' AND end_date<:today THEN 1 ELSE 0 END) AS overdue FROM tasks GROUP BY project_id) t ON t.project_id=p.id
 """;
}
