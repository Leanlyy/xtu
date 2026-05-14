package logic

import (
	"context"
	"errors"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
)

type SafeSessionAddLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewSafeSessionAddLogic(ctx context.Context, svcCtx *svc.ServiceContext) *SafeSessionAddLogic {
	return &SafeSessionAddLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *SafeSessionAddLogic) SafeSessionAdd(req *types.SafeSessionAddRequest) (resp *types.SafeSessionAddResponse, err error) {
	if req.TargetType != "user" && req.TargetType != "group" {
		return nil, errors.New("targetType 只能是 user 或 group")
	}
	if req.TargetID == 0 {
		return nil, errors.New("targetID 不能为空")
	}
	var count int64
	l.svcCtx.DB.Model(&user_models.UserSafeSessionModel{}).
		Where("user_id = ? and target_type = ? and target_id = ?", req.UserID, req.TargetType, req.TargetID).
		Count(&count)
	if count > 0 {
		return &types.SafeSessionAddResponse{}, nil
	}
	err = l.svcCtx.DB.Create(&user_models.UserSafeSessionModel{
		UserID:     req.UserID,
		TargetType: req.TargetType,
		TargetID:   req.TargetID,
	}).Error
	if err != nil {
		logx.Error(err)
		return nil, errors.New("加入保险箱失败")
	}
	return &types.SafeSessionAddResponse{}, nil
}
