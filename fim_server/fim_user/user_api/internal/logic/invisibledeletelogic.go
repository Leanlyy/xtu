package logic

import (
	"context"
	"errors"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
)

type InvisibleDeleteLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewInvisibleDeleteLogic(ctx context.Context, svcCtx *svc.ServiceContext) *InvisibleDeleteLogic {
	return &InvisibleDeleteLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *InvisibleDeleteLogic) InvisibleDelete(req *types.InvisibleDeleteRequest) (resp *types.InvisibleDeleteResponse, err error) {
	err = l.svcCtx.DB.Where("user_id = ? and invisible_user_id = ?", req.UserID, req.InvisibleUserID).Delete(&user_models.UserInvisibleModel{}).Error
	if err != nil {
		logx.Error(err)
		return nil, errors.New("取消隐身失败")
	}
	return &types.InvisibleDeleteResponse{}, nil
}
