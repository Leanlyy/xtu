package logic

import (
	"context"
	"encoding/json"
	"errors"
	"fim_server/fim_user/user_models"
	"fim_server/fim_user/user_rpc/types/user_rpc"
	"fmt"

	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"

	"github.com/zeromicro/go-zero/core/logx"
)

type FriendInfoLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewFriendInfoLogic(ctx context.Context, svcCtx *svc.ServiceContext) *FriendInfoLogic {
	return &FriendInfoLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *FriendInfoLogic) FriendInfo(req *types.FriendInfoRequest) (resp *types.FriendInfoResponse, err error) {
	// 确定你查的这个用户是自己的好友
	var friend user_models.FriendModel
	if !friend.IsFriend(l.svcCtx.DB, req.UserID, req.FriendID) {
		return nil, errors.New("他不是你的好友哦~")
	}
	res, err := l.svcCtx.UserRpc.UserInfo(l.ctx, &user_rpc.UserInfoRequest{
		UserId: uint32(req.FriendID),
	})
	if err != nil {
		return nil, errors.New(err.Error())
	}

	var friendUser user_models.UserModel
	json.Unmarshal(res.Data, &friendUser)

	// 在线状态：Redis online hash 命中 + 好友未对我隐身
	isOnline := false
	if l.svcCtx.Redis.HExists(context.Background(), "online", fmt.Sprintf("%d", req.FriendID)).Val() {
		isOnline = true
	}
	if isOnline {
		var invisibleCount int64
		l.svcCtx.DB.Model(&user_models.UserInvisibleModel{}).
			Where("user_id = ? and invisible_user_id = ?", req.FriendID, req.UserID).
			Count(&invisibleCount)
		if invisibleCount > 0 {
			isOnline = false
		}
	}

	response := types.FriendInfoResponse{
		UserID:    friendUser.ID,
		Nickname:  friendUser.Nickname,
		Abstract:  friendUser.Abstract,
		Avatar:    friendUser.Avatar,
		PublicKey: friendUser.PublicKey,
		Notice:    friend.GetUserNotice(req.UserID),
		IsOnline:  isOnline,
	}

	return &response, nil
}
