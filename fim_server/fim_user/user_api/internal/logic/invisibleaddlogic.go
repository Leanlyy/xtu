package logic

import (
	"context"
	"errors"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
)

type InvisibleAddLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewInvisibleAddLogic(ctx context.Context, svcCtx *svc.ServiceContext) *InvisibleAddLogic {
	return &InvisibleAddLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *InvisibleAddLogic) InvisibleAdd(req *types.InvisibleAddRequest) (resp *types.InvisibleAddResponse, err error) {
	// 检查是否已经是好友
	var friend user_models.FriendModel
	if !friend.IsFriend(l.svcCtx.DB, req.UserID, req.InvisibleUserID) {
		return nil, errors.New("只能对好友设置隐身")
	}
	// 检查是否已存在
	var count int64
	l.svcCtx.DB.Model(&user_models.UserInvisibleModel{}).Where("user_id = ? and invisible_user_id = ?", req.UserID, req.InvisibleUserID).Count(&count)
	if count > 0 {
		return &types.InvisibleAddResponse{}, nil
	}
	err = l.svcCtx.DB.Create(&user_models.UserInvisibleModel{
		UserID:          req.UserID,
		InvisibleUserID: req.InvisibleUserID,
	}).Error
	if err != nil {
		logx.Error(err)
		return nil, errors.New("设置隐身失败")
	}
	return &types.InvisibleAddResponse{}, nil
}
