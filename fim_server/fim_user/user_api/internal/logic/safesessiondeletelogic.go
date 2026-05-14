package logic

import (
	"context"
	"errors"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
)

type SafeSessionDeleteLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewSafeSessionDeleteLogic(ctx context.Context, svcCtx *svc.ServiceContext) *SafeSessionDeleteLogic {
	return &SafeSessionDeleteLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *SafeSessionDeleteLogic) SafeSessionDelete(req *types.SafeSessionDeleteRequest) (resp *types.SafeSessionDeleteResponse, err error) {
	err = l.svcCtx.DB.
		Where("user_id = ? and target_type = ? and target_id = ?", req.UserID, req.TargetType, req.TargetID).
		Delete(&user_models.UserSafeSessionModel{}).Error
	if err != nil {
		logx.Error(err)
		return nil, errors.New("移出保险箱失败")
	}
	return &types.SafeSessionDeleteResponse{}, nil
}
