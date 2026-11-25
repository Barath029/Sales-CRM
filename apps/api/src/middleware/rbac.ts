import { Request, Response, NextFunction } from 'express';

const ROLE_HIERARCHY: Record<string, number> = {
  admin: 4,
  sales_manager: 3,
  sales_rep: 2,
  viewer: 1,
};

export function requireRole(minimumRole: 'admin' | 'sales_manager' | 'sales_rep' | 'viewer') {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.membership) {
      res.status(403).json({ error: 'No workspace membership found' });
      return;
    }

    const userRoleScore = ROLE_HIERARCHY[req.membership.role] || 0;
    const requiredRoleScore = ROLE_HIERARCHY[minimumRole] || 0;

    if (userRoleScore < requiredRoleScore) {
      res.status(403).json({
        error: `Insufficient permissions. Requires role '${minimumRole}' or higher. Your role: '${req.membership.role}'.`,
      });
      return;
    }

    next();
  };
}
